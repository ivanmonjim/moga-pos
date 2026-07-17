import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { TenantDbContext } from '../../common/tenant-db/tenant-db.context';
import { AuditService } from '../../audit/audit.service';
import { CreateComandaDto } from './dto/create-comanda.dto';
import { AddItemDto } from './dto/add-item.dto';
import { CancelarItemDto } from './dto/cancelar-item.dto';
import { CobrarComandaDto } from './dto/cobrar-comanda.dto';
import { CobrarParcialDto } from './dto/cobrar-parcial.dto';
import { AplicarDescuentoDto } from './dto/aplicar-descuento.dto';
import { CambiarMesaDto } from './dto/cambiar-mesa.dto';

@Injectable()
export class ComandasService {
  constructor(private ctx: TenantDbContext, private audit: AuditService) {}
  private get prisma() {
    return this.ctx.db;
  }

  async autorizadores(empresaId: string) {
    const usuarios = await this.prisma.usuarioEmpresa.findMany({
      where: { empresaId, activo: true },
      include: { rol: { include: { permisos: { include: { permiso: true } } } } },
    });
    return usuarios
      .filter((u) => u.rol.permisos.some((rp) => rp.permiso.clave === 'comanda.autorizar'))
      .map((u) => ({ id: u.id, nombre: u.nombre }));
  }

  activas(sucursalId: string) {
    return this.prisma.comanda.findMany({
      where: { sucursalId, estado: { notIn: ['PAGADA', 'CANCELADA'] } },
      include: {
        mesa: true,
        detalles: { include: { producto: true, observaciones: true } },
        descuentos: true,
        pagos: { select: { total: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async crear(empresaId: string, sucursalId: string, meseroId: string, dto: CreateComandaDto) {
    if (dto.mesaId) {
      const mesa = await this.prisma.mesa.findUnique({ where: { id: dto.mesaId } });
      if (!mesa || mesa.sucursalId !== sucursalId) throw new BadRequestException('Mesa inválida.');
    }

    const ultima = await this.prisma.comanda.findFirst({ where: { sucursalId }, orderBy: { numero: 'desc' } });
    const numero = (ultima?.numero ?? 0) + 1;

    const comanda = await this.prisma.comanda.create({
      data: {
        sucursalId,
        numero,
        mesaId: dto.mesaId,
        clienteNombre: dto.clienteNombre,
        tipoPedido: dto.tipoPedido,
        meseroId,
      },
    });

    if (dto.mesaId) {
      await this.prisma.mesa.update({ where: { id: dto.mesaId }, data: { estado: 'OCUPADA' } });
    }

    return comanda;
  }

  private async getComandaOrThrow(empresaId: string, sucursalId: string, comandaId: string) {
    const comanda = await this.prisma.comanda.findUnique({
      where: { id: comandaId },
      include: { detalles: { include: { producto: true } } },
    });
    if (!comanda || comanda.sucursalId !== sucursalId) throw new NotFoundException('Comanda no encontrada.');
    return comanda;
  }

  async agregarItem(empresaId: string, sucursalId: string, comandaId: string, dto: AddItemDto) {
    const comanda = await this.getComandaOrThrow(empresaId, sucursalId, comandaId);
    if (comanda.estado === 'PAGADA' || comanda.estado === 'CANCELADA') {
      throw new ConflictException('Esta comanda ya está cerrada.');
    }

    const producto = await this.prisma.producto.findUnique({ where: { id: dto.productoId }, include: { variantes: true, extras: true } });
    if (!producto || producto.empresaId !== empresaId) throw new NotFoundException('Producto no encontrado.');
    if (producto.agotado || !producto.disponible || !producto.activo) {
      throw new BadRequestException('Este producto no está disponible.');
    }

    let precioUnitario = Number(producto.precio);
    if (dto.varianteId) {
      const variante = producto.variantes.find((v) => v.id === dto.varianteId);
      if (!variante) throw new BadRequestException('Variante inválida para este producto.');
      precioUnitario += Number(variante.precioExtra);
    }

    const extrasSeleccionados = (dto.extras ?? []).map((sel) => {
      const extra = producto.extras.find((e) => e.nombre === sel.nombre);
      if (!extra) throw new BadRequestException(`Extra "${sel.nombre}" inválido para este producto.`);
      return { nombre: extra.nombre, precioExtra: Number(extra.precioExtra) };
    });

    return this.prisma.detalleComanda.create({
      data: {
        comandaId,
        productoId: producto.id,
        varianteId: dto.varianteId,
        cantidad: dto.cantidad,
        precioUnitario,
        extrasJson: extrasSeleccionados,
        observaciones: dto.observaciones ? { create: dto.observaciones.map((texto) => ({ texto })) } : undefined,
      },
      include: { observaciones: true },
    });
  }

  async enviarCocina(empresaId: string, sucursalId: string, comandaId: string) {
    await this.getComandaOrThrow(empresaId, sucursalId, comandaId);
    return this.prisma.comanda.update({ where: { id: comandaId }, data: { estado: 'ENVIADA_COCINA' } });
  }

  /**
   * Quitar un producto mientras la comanda sigue ABIERTA (nada se ha enviado
   * a cocina todavía) no requiere autorización — es simplemente corregir el
   * pedido antes de comprometerlo. Una vez enviado, la única vía es
   * cancelarItem() con autorización, para dejar rastro de auditoría.
   */
  async quitarItem(empresaId: string, sucursalId: string, comandaId: string, detalleId: string) {
    const comanda = await this.getComandaOrThrow(empresaId, sucursalId, comandaId);
    if (comanda.estado !== 'ABIERTA') {
      throw new ConflictException('Esta comanda ya fue enviada a cocina — usa cancelar con autorización.');
    }
    const detalle = comanda.detalles.find((d) => d.id === detalleId);
    if (!detalle) throw new NotFoundException('Producto no encontrado en la comanda.');

    await this.prisma.detalleComanda.delete({ where: { id: detalleId } });
    return { ok: true };
  }

  async cambiarMesa(empresaId: string, sucursalId: string, comandaId: string, dto: CambiarMesaDto) {
    const comanda = await this.getComandaOrThrow(empresaId, sucursalId, comandaId);
    if (comanda.estado === 'PAGADA' || comanda.estado === 'CANCELADA') {
      throw new ConflictException('Esta comanda ya está cerrada.');
    }
    if (dto.mesaId) {
      const mesa = await this.prisma.mesa.findUnique({ where: { id: dto.mesaId } });
      if (!mesa || mesa.sucursalId !== sucursalId) throw new BadRequestException('Mesa inválida.');
    }
    return this.prisma.comanda.update({ where: { id: comandaId }, data: { mesaId: dto.mesaId ?? null } });
  }

  async aplicarDescuento(empresaId: string, sucursalId: string, usuarioId: string, comandaId: string, dto: AplicarDescuentoDto) {
    const comanda = await this.getComandaOrThrow(empresaId, sucursalId, comandaId);
    if (comanda.estado === 'PAGADA' || comanda.estado === 'CANCELADA') {
      throw new ConflictException('Esta comanda ya está cerrada.');
    }

    await this.verificarAutorizacion(empresaId, dto.autorizadoPorId, {
      password: dto.autorizadoPorPassword,
      pin: dto.autorizadoPorPin,
    });

    const descuento = await this.prisma.descuento.create({
      data: {
        comandaId,
        tipo: dto.tipo,
        valor: dto.valor,
        motivo: dto.motivo,
        autorizadoPor: dto.autorizadoPorId,
      },
    });

    await this.audit.log({
      empresaId,
      sucursalId,
      usuarioId,
      accion: 'comanda.descuento_aplicado',
      entidad: 'Descuento',
      entidadId: descuento.id,
      valorNuevo: { tipo: dto.tipo, valor: dto.valor },
      motivo: dto.motivo,
    });

    return descuento;
  }

  private async verificarAutorizacion(empresaId: string, autorizadoPorId: string, credencial: { password?: string; pin?: string }) {
    const autorizador = await this.prisma.usuarioEmpresa.findUnique({
      where: { id: autorizadoPorId },
      include: { rol: { include: { permisos: { include: { permiso: true } } } } },
    });
    if (!autorizador || autorizador.empresaId !== empresaId || !autorizador.activo) {
      throw new ForbiddenException('Autorizador inválido.');
    }
    const permisos = autorizador.rol.permisos.map((rp) => rp.permiso.clave);
    if (!permisos.includes('comanda.autorizar')) {
      throw new ForbiddenException('Ese usuario no tiene permiso para autorizar esta acción.');
    }

    const credencialValida = credencial.pin && autorizador.pinHash
      ? await bcrypt.compare(credencial.pin, autorizador.pinHash)
      : credencial.password
      ? await bcrypt.compare(credencial.password, autorizador.passwordHash)
      : false;

    if (!credencialValida) throw new ForbiddenException('PIN o contraseña de autorización incorrectos.');
    return autorizador;
  }

  async cancelarItem(empresaId: string, sucursalId: string, usuarioId: string, comandaId: string, dto: CancelarItemDto) {
    const comanda = await this.getComandaOrThrow(empresaId, sucursalId, comandaId);
    const detalle = comanda.detalles.find((d) => d.id === dto.detalleComandaId);
    if (!detalle) throw new NotFoundException('Producto no encontrado en la comanda.');
    if (dto.cantidad > detalle.cantidad) throw new BadRequestException('La cantidad a cancelar excede lo pedido.');

    await this.verificarAutorizacion(empresaId, dto.autorizadoPorId, {
      password: dto.autorizadoPorPassword,
      pin: dto.autorizadoPorPin,
    });

    const valorCancelado = Number(detalle.precioUnitario) * dto.cantidad;

    // Ya estamos dentro de la transacción de la request (TenantRlsInterceptor);
    // estos dos pasos son atómicos entre sí sin necesidad de una transacción anidada.
    const restante = detalle.cantidad - dto.cantidad;
    if (restante === 0) {
      await this.prisma.detalleComanda.delete({ where: { id: detalle.id } });
    } else {
      await this.prisma.detalleComanda.update({ where: { id: detalle.id }, data: { cantidad: restante } });
    }

    const cancelacion = await this.prisma.cancelacion.create({
      data: {
        empresaId,
        sucursalId,
        comandaId,
        detalleComandaId: restante === 0 ? null : detalle.id,
        cantidad: dto.cantidad,
        valorCancelado,
        usuarioId,
        autorizadoPorId: dto.autorizadoPorId,
        motivo: dto.motivo,
      },
    });

    await this.audit.log({
      empresaId,
      sucursalId,
      usuarioId,
      accion: 'comanda.producto_cancelado',
      entidad: 'DetalleComanda',
      entidadId: detalle.id,
      valorNuevo: { cantidad: dto.cantidad, valorCancelado },
      motivo: dto.motivo,
    });

    return cancelacion;
  }

  /** Recalcula subtotal/impuestos/descuento a partir de precios ya
   * congelados al agregar cada producto — el frontend nunca envía totales. */
  private calcularTotales(comanda: {
    detalles: Array<{ cantidad: number; precioUnitario: any; extrasJson: any; producto: { impuestoPct: any } }>;
    descuentos: Array<{ tipo: string; valor: any }>;
  }) {
    let subtotal = 0;
    let impuestos = 0;
    for (const d of comanda.detalles) {
      const extras = Array.isArray(d.extrasJson) ? (d.extrasJson as any[]) : [];
      const extrasTotal = extras.reduce((acc, e) => acc + Number(e.precioExtra ?? 0), 0);
      const lineaBase = (Number(d.precioUnitario) + extrasTotal) * d.cantidad;
      subtotal += lineaBase;
      impuestos += lineaBase * (Number(d.producto.impuestoPct) / 100);
    }

    let descuento = comanda.descuentos.reduce((acc, d) => {
      const valor = Number(d.valor);
      return acc + (d.tipo === 'PORCENTAJE' ? (subtotal + impuestos) * (valor / 100) : valor);
    }, 0);
    descuento = Math.min(descuento, subtotal + impuestos);

    return { subtotal, impuestos, descuento };
  }

  async cobrar(empresaId: string, sucursalId: string, usuarioId: string, comandaId: string, dto: CobrarComandaDto) {
    const existente = await this.prisma.pagoVenta.findUnique({ where: { idempotencyKey: dto.idempotencyKey } });
    if (existente) return existente; // reintento idempotente: no duplicar el cobro

    const comanda = await this.prisma.comanda.findUnique({
      where: { id: comandaId },
      include: { detalles: { include: { producto: true } }, descuentos: true },
    });
    if (!comanda || comanda.sucursalId !== sucursalId) throw new NotFoundException('Comanda no encontrada.');
    if (comanda.estado === 'PAGADA') throw new ConflictException('Esta comanda ya fue cobrada.');
    if (comanda.estado === 'CANCELADA') throw new ConflictException('Esta comanda está cancelada.');
    if (comanda.detalles.length === 0) throw new BadRequestException('La comanda no tiene productos.');

    const turno = await this.prisma.turnoCaja.findFirst({ where: { usuarioId, estado: 'ABIERTO' } });
    if (!turno) throw new ForbiddenException('No tienes una caja abierta para cobrar.');

    const { subtotal, impuestos, descuento: descuentoBase } = this.calcularTotales(comanda);
    let descuento = descuentoBase;

    const propina = dto.propina ?? 0;
    let total = subtotal + impuestos - descuento + propina;
    let montoEfectivo = 0;
    let montoRecibido: number | null = dto.montoRecibido ?? null;
    let cambio = 0;

    if (dto.metodoPago === 'CORTESIA') {
      if (!dto.autorizadoPorId) throw new ForbiddenException('Una cortesía requiere autorización.');
      await this.verificarAutorizacion(empresaId, dto.autorizadoPorId, {
        password: dto.autorizadoPorPassword,
        pin: dto.autorizadoPorPin,
      });
      descuento = subtotal + impuestos; // la cortesía condona el resto, ignorando descuentos parciales previos
      total = propina; // normalmente 0, salvo que se permita propina en cortesías
      montoEfectivo = 0;
    } else if (dto.metodoPago === 'EFECTIVO') {
      if (montoRecibido === null || montoRecibido < total) {
        throw new BadRequestException('El monto recibido es menor al total.');
      }
      cambio = montoRecibido - total;
      montoEfectivo = total;
    } else if (dto.metodoPago === 'TARJETA' || dto.metodoPago === 'TRANSFERENCIA') {
      montoRecibido = total;
      montoEfectivo = 0;
    } else if (dto.metodoPago === 'MIXTO') {
      const efectivoParte = dto.montoEfectivoMixto ?? 0;
      const noEfectivoParte = dto.montoNoEfectivoMixto ?? 0;
      if (Math.abs(efectivoParte + noEfectivoParte - total) > 0.01) {
        throw new BadRequestException('La suma de las partes del pago mixto no coincide con el total.');
      }
      montoEfectivo = efectivoParte;
      montoRecibido = total;
    }

    const metodo = await this.prisma.metodoPago.findUnique({ where: { clave: dto.metodoPago } });
    if (!metodo) throw new BadRequestException('Método de pago no configurado en el sistema.');

    const pago = await this.prisma.pagoVenta.create({
      data: {
        comandaId,
        metodoPagoId: metodo.id,
        subtotal,
        descuento,
        impuestos,
        propina,
        total,
        montoRecibido: montoRecibido ?? total,
        montoEfectivo,
        cambio,
        turnoId: turno.id,
        usuarioId,
        idempotencyKey: dto.idempotencyKey,
      },
    });

    await this.prisma.comanda.update({ where: { id: comandaId }, data: { estado: 'PAGADA', turnoId: turno.id } });
    if (comanda.mesaId) {
      await this.prisma.mesa.update({ where: { id: comanda.mesaId }, data: { estado: 'LIBRE' } });
    }

    await this.audit.log({
      empresaId,
      sucursalId,
      usuarioId,
      accion: 'venta.cobrada',
      entidad: 'PagoVenta',
      entidadId: pago.id,
      valorNuevo: { total, metodoPago: dto.metodoPago, montoEfectivo },
    });

    return pago;
  }

  /**
   * División de cuenta: cada llamada cobra una parte (monto) de la comanda.
   * La comanda solo pasa a PAGADA cuando la suma de las partes cubre el
   * total. Cada parte es su propio PagoVenta — así el efectivo real que
   * entra a la caja (montoEfectivo) se sigue calculando por transacción,
   * igual que en un cobro completo.
   */
  async cobrarParcial(empresaId: string, sucursalId: string, usuarioId: string, comandaId: string, dto: CobrarParcialDto) {
    const existente = await this.prisma.pagoVenta.findUnique({ where: { idempotencyKey: dto.idempotencyKey } });
    if (existente) return { pago: existente, saldoPendiente: 0, comandaPagada: true };

    const comanda = await this.prisma.comanda.findUnique({
      where: { id: comandaId },
      include: { detalles: { include: { producto: true } }, descuentos: true, pagos: true },
    });
    if (!comanda || comanda.sucursalId !== sucursalId) throw new NotFoundException('Comanda no encontrada.');
    if (comanda.estado === 'PAGADA') throw new ConflictException('Esta comanda ya fue cobrada.');
    if (comanda.estado === 'CANCELADA') throw new ConflictException('Esta comanda está cancelada.');
    if (comanda.detalles.length === 0) throw new BadRequestException('La comanda no tiene productos.');

    const turno = await this.prisma.turnoCaja.findFirst({ where: { usuarioId, estado: 'ABIERTO' } });
    if (!turno) throw new ForbiddenException('No tienes una caja abierta para cobrar.');

    const { subtotal, impuestos, descuento } = this.calcularTotales(comanda);
    const totalComanda = subtotal + impuestos - descuento;
    const yaPagado = comanda.pagos.reduce((acc, p) => acc + Number(p.total), 0);
    const saldoPendiente = Math.round((totalComanda - yaPagado) * 100) / 100;

    if (saldoPendiente <= 0) throw new ConflictException('Esta comanda ya está completamente pagada.');
    if (dto.monto > saldoPendiente + 0.01) {
      throw new BadRequestException(`Esta parte ($${dto.monto.toFixed(2)}) excede el saldo pendiente ($${saldoPendiente.toFixed(2)}).`);
    }

    let montoEfectivo = 0;
    let montoRecibido = dto.montoRecibido ?? dto.monto;
    let cambio = 0;

    if (dto.metodoPago === 'EFECTIVO') {
      if (dto.montoRecibido === undefined || dto.montoRecibido < dto.monto) {
        throw new BadRequestException('El monto recibido es menor a esta parte.');
      }
      cambio = dto.montoRecibido - dto.monto;
      montoEfectivo = dto.monto;
    } else if (dto.metodoPago === 'TARJETA' || dto.metodoPago === 'TRANSFERENCIA') {
      montoRecibido = dto.monto;
      montoEfectivo = 0;
    } else if (dto.metodoPago === 'MIXTO') {
      const efectivoParte = dto.montoEfectivoMixto ?? 0;
      const noEfectivoParte = dto.montoNoEfectivoMixto ?? 0;
      if (Math.abs(efectivoParte + noEfectivoParte - dto.monto) > 0.01) {
        throw new BadRequestException('La suma de las partes del pago mixto no coincide con el monto de esta parte.');
      }
      montoEfectivo = efectivoParte;
      montoRecibido = dto.monto;
    }

    const metodo = await this.prisma.metodoPago.findUnique({ where: { clave: dto.metodoPago } });
    if (!metodo) throw new BadRequestException('Método de pago no configurado en el sistema.');

    const saldoRestanteTrasEsta = Math.round((saldoPendiente - dto.monto) * 100) / 100;
    const comandaPagada = saldoRestanteTrasEsta <= 0.01;

    const pago = await this.prisma.pagoVenta.create({
      data: {
        comandaId,
        metodoPagoId: metodo.id,
        subtotal: dto.monto,
        descuento: 0,
        impuestos: 0,
        propina: 0,
        total: dto.monto,
        montoRecibido,
        montoEfectivo,
        cambio,
        turnoId: turno.id,
        usuarioId,
        idempotencyKey: dto.idempotencyKey,
      },
    });

    if (comandaPagada) {
      await this.prisma.comanda.update({ where: { id: comandaId }, data: { estado: 'PAGADA', turnoId: turno.id } });
      if (comanda.mesaId) {
        await this.prisma.mesa.update({ where: { id: comanda.mesaId }, data: { estado: 'LIBRE' } });
      }
    }

    await this.audit.log({
      empresaId,
      sucursalId,
      usuarioId,
      accion: 'venta.cobrada_parcial',
      entidad: 'PagoVenta',
      entidadId: pago.id,
      valorNuevo: { monto: dto.monto, metodoPago: dto.metodoPago, montoEfectivo, saldoPendiente: saldoRestanteTrasEsta },
    });

    return { pago, saldoPendiente: Math.max(0, saldoRestanteTrasEsta), comandaPagada };
  }
}
