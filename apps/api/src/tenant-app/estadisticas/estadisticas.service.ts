import { Injectable } from '@nestjs/common';
import { TenantDbContext } from '../../common/tenant-db/tenant-db.context';

export type Periodo = 'HOY' | 'AYER' | 'SEMANA' | 'MES' | 'MES_ANTERIOR' | 'ANIO' | 'PERSONALIZADO';

function inicioDelDia(d: Date) {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  return r;
}
function finDelDia(d: Date) {
  const r = new Date(d);
  r.setHours(23, 59, 59, 999);
  return r;
}

function resolverRango(periodo: Periodo, desde?: string, hasta?: string): { inicio: Date; fin: Date } {
  const hoy = new Date();
  switch (periodo) {
    case 'HOY':
      return { inicio: inicioDelDia(hoy), fin: finDelDia(hoy) };
    case 'AYER': {
      const ayer = new Date(hoy);
      ayer.setDate(ayer.getDate() - 1);
      return { inicio: inicioDelDia(ayer), fin: finDelDia(ayer) };
    }
    case 'SEMANA': {
      const inicio = new Date(hoy);
      const diaSemana = (inicio.getDay() + 6) % 7; // lunes = 0
      inicio.setDate(inicio.getDate() - diaSemana);
      return { inicio: inicioDelDia(inicio), fin: finDelDia(hoy) };
    }
    case 'MES': {
      const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      return { inicio: inicioDelDia(inicio), fin: finDelDia(hoy) };
    }
    case 'MES_ANTERIOR': {
      const inicio = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
      const fin = new Date(hoy.getFullYear(), hoy.getMonth(), 0);
      return { inicio: inicioDelDia(inicio), fin: finDelDia(fin) };
    }
    case 'ANIO': {
      const inicio = new Date(hoy.getFullYear(), 0, 1);
      return { inicio: inicioDelDia(inicio), fin: finDelDia(hoy) };
    }
    case 'PERSONALIZADO':
    default:
      return {
        inicio: desde ? inicioDelDia(new Date(desde)) : inicioDelDia(hoy),
        fin: hasta ? finDelDia(new Date(hasta)) : finDelDia(hoy),
      };
  }
}

@Injectable()
export class EstadisticasService {
  constructor(private ctx: TenantDbContext) {}
  private get prisma() {
    return this.ctx.db;
  }

  async resumen(
    sucursalId: string,
    opts: { periodo: Periodo; desde?: string; hasta?: string; cajaId?: string; usuarioId?: string },
  ) {
    const { inicio, fin } = resolverRango(opts.periodo, opts.desde, opts.hasta);
    const duracionMs = fin.getTime() - inicio.getTime();
    const inicioAnterior = new Date(inicio.getTime() - duracionMs - 1);
    const finAnterior = new Date(inicio.getTime() - 1);

    const [pagos, pagosAnterior] = await Promise.all([
      this.cargarPagos(sucursalId, inicio, fin, opts),
      this.cargarPagos(sucursalId, inicioAnterior, finAnterior, opts),
    ]);

    const totalVentas = pagos.reduce((acc, p) => acc + Number(p.total), 0);
    const numeroPedidos = pagos.length;
    const ticketPromedio = numeroPedidos > 0 ? totalVentas / numeroPedidos : 0;
    const totalVentasAnterior = pagosAnterior.reduce((acc, p) => acc + Number(p.total), 0);
    const variacionPct = totalVentasAnterior > 0 ? ((totalVentas - totalVentasAnterior) / totalVentasAnterior) * 100 : null;

    const porMetodo: Record<string, number> = {};
    const porCajero = new Map<string, number>();
    const porHora = Array.from({ length: 24 }, () => 0);
    const porProducto = new Map<string, { cantidad: number; monto: number }>();
    const porCategoria = new Map<string, number>();
    let descuentosTotal = 0;
    let cancelacionesTotal = 0;

    for (const p of pagos) {
      porMetodo[p.metodoPago.clave] = (porMetodo[p.metodoPago.clave] ?? 0) + Number(p.total);
      porCajero.set(p.usuario.nombre, (porCajero.get(p.usuario.nombre) ?? 0) + Number(p.total));
      porHora[new Date(p.createdAt).getHours()] += Number(p.total);
      descuentosTotal += Number(p.descuento);

      for (const d of p.comanda.detalles) {
        const actual = porProducto.get(d.producto.nombre) ?? { cantidad: 0, monto: 0 };
        actual.cantidad += d.cantidad;
        actual.monto += Number(d.precioUnitario) * d.cantidad;
        porProducto.set(d.producto.nombre, actual);

        porCategoria.set(d.producto.categoria.nombre, (porCategoria.get(d.producto.categoria.nombre) ?? 0) + d.cantidad);
      }
    }

    const cancelaciones = await this.prisma.cancelacion.findMany({
      where: { sucursalId, createdAt: { gte: inicio, lte: fin } },
    });
    cancelacionesTotal = cancelaciones.reduce((acc, c) => acc + Number(c.valorCancelado), 0);

    const productos = Array.from(porProducto.entries())
      .map(([nombre, v]) => ({ nombre, ...v }))
      .sort((a, b) => b.cantidad - a.cantidad);

    return {
      rango: { inicio, fin },
      totalVentas,
      numeroPedidos,
      ticketPromedio,
      variacionPct,
      porMetodo,
      porCajero: Object.fromEntries(porCajero),
      porHora,
      productoMasVendido: productos[0] ?? null,
      productosMenosVendidos: productos.slice(-5).reverse(),
      topProductos: productos.slice(0, 10),
      categoriaMasVendida: Array.from(porCategoria.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      descuentosTotal,
      cancelacionesTotal,
    };
  }

  private async cargarPagos(
    sucursalId: string,
    inicio: Date,
    fin: Date,
    opts: { cajaId?: string; usuarioId?: string },
  ) {
    const pagos = await this.prisma.pagoVenta.findMany({
      where: {
        createdAt: { gte: inicio, lte: fin },
        comanda: { sucursalId },
        usuarioId: opts.usuarioId || undefined,
      },
      include: {
        metodoPago: true,
        usuario: { select: { nombre: true } },
        turno: { select: { cajaId: true } },
        comanda: { include: { detalles: { include: { producto: { include: { categoria: true } } } } } },
      },
    });
    return opts.cajaId ? pagos.filter((p) => p.turno.cajaId === opts.cajaId) : pagos;
  }
}
