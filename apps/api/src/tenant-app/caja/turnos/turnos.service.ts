import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { TenantDbContext } from '../../../common/tenant-db/tenant-db.context';
import { AuditService } from '../../../audit/audit.service';
import { AbrirTurnoDto } from './dto/abrir-turno.dto';
import { CerrarTurnoDto } from './dto/cerrar-turno.dto';

@Injectable()
export class TurnosService {
  constructor(private ctx: TenantDbContext, private audit: AuditService) {}
  private get prisma() {
    return this.ctx.db;
  }

  async actual(empresaId: string, sucursalId: string) {
    return this.prisma.turnoCaja.findFirst({
      where: { estado: 'ABIERTO', caja: { sucursalId } },
      include: { caja: true },
    });
  }

  async historial(sucursalId: string) {
    return this.prisma.turnoCaja.findMany({
      where: { caja: { sucursalId }, estado: 'CERRADO' },
      include: { caja: true, usuario: { select: { nombre: true } } },
      orderBy: { cerradoEn: 'desc' },
      take: 100,
    });
  }

  async abrir(empresaId: string, sucursalId: string, usuarioId: string, dto: AbrirTurnoDto) {
    const caja = await this.prisma.caja.findUnique({ where: { id: dto.cajaId } });
    if (!caja || caja.sucursalId !== sucursalId) {
      throw new ForbiddenException('Esa caja no pertenece a tu sucursal.');
    }

    // Toda la request ya corre dentro de una transacción (TenantRlsInterceptor),
    // así que esta comprobación + creación ya son atómicas entre sí. La
    // verdadera defensa contra dos aperturas concurrentes desde conexiones
    // distintas es el índice único parcial (caja_id) WHERE estado='ABIERTO':
    // si dos requests llegan al mismo tiempo, Prisma lanza P2002 y lo
    // traducimos abajo al mismo error de negocio.
    let turno;
    try {
      const abierto = await this.prisma.turnoCaja.findFirst({ where: { cajaId: dto.cajaId, estado: 'ABIERTO' } });
      if (abierto) throw new ConflictException('Esta caja ya tiene un turno abierto.');

      turno = await this.prisma.turnoCaja.create({
        data: {
          cajaId: dto.cajaId,
          usuarioId,
          fondoInicial: dto.fondoInicial,
          observacion: dto.observacion,
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Esta caja ya tiene un turno abierto.');
      }
      throw err;
    }

    await this.audit.log({
      empresaId,
      sucursalId,
      usuarioId,
      accion: 'caja.turno_abierto',
      entidad: 'TurnoCaja',
      entidadId: turno.id,
      valorNuevo: { fondoInicial: dto.fondoInicial, cajaId: dto.cajaId },
    });

    return turno;
  }

  async cerrar(empresaId: string, sucursalId: string, usuarioId: string, turnoId: string, dto: CerrarTurnoDto) {
    const turno = await this.prisma.turnoCaja.findUnique({ where: { id: turnoId }, include: { caja: true } });
    if (!turno || turno.caja.sucursalId !== sucursalId) throw new NotFoundException('Turno no encontrado.');
    if (turno.estado === 'CERRADO') throw new ConflictException('Este turno ya fue cerrado.');

    const [pagosEfectivo, entradas, retiros, devolucionesEfectivo] = await Promise.all([
      this.prisma.pagoVenta.aggregate({ _sum: { montoEfectivo: true }, where: { turnoId } }),
      this.prisma.movimientoCaja.aggregate({ _sum: { monto: true }, where: { turnoId, tipo: 'ENTRADA' } }),
      this.prisma.movimientoCaja.aggregate({ _sum: { monto: true }, where: { turnoId, tipo: { in: ['RETIRO', 'PAGO_PROVEEDOR'] } } }),
      this.prisma.devolucion.aggregate({ _sum: { monto: true }, where: { afectaEfectivo: true, pagoVenta: { turnoId } } }),
    ]);

    const fondoInicial = Number(turno.fondoInicial);
    const totalEfectivo = Number(pagosEfectivo._sum.montoEfectivo ?? 0);
    const totalEntradas = Number(entradas._sum.monto ?? 0);
    const totalRetiros = Number(retiros._sum.monto ?? 0);
    const totalDevoluciones = Number(devolucionesEfectivo._sum.monto ?? 0);

    const efectivoEsperado = fondoInicial + totalEfectivo + totalEntradas - totalRetiros - totalDevoluciones;
    const diferencia = dto.efectivoContado - efectivoEsperado;

    const cerrado = await this.prisma.turnoCaja.update({
      where: { id: turnoId },
      data: {
        estado: 'CERRADO',
        cerradoEn: new Date(),
        efectivoEsperado,
        efectivoContado: dto.efectivoContado,
        diferencia,
        observacion: dto.observacion ?? turno.observacion,
      },
    });

    await this.audit.log({
      empresaId,
      sucursalId,
      usuarioId,
      accion: 'caja.turno_cerrado',
      entidad: 'TurnoCaja',
      entidadId: turnoId,
      valorNuevo: { efectivoEsperado, efectivoContado: dto.efectivoContado, diferencia },
    });

    return cerrado;
  }
}
