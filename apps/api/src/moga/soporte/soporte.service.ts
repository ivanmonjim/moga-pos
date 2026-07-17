import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';

@Injectable()
export class SoporteService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async iniciar(empresaId: string, usuarioMogaId: string, motivo: string) {
    const empresa = await this.prisma.empresa.findUnique({ where: { id: empresaId } });
    if (!empresa) throw new NotFoundException('Empresa no encontrada.');

    const abierta = await this.prisma.sesionSoporte.findFirst({
      where: { usuarioMogaId, empresaId, finalizadaEn: null },
    });
    if (abierta) throw new BadRequestException('Ya tienes una sesión de soporte abierta con esta empresa.');

    const sesion = await this.prisma.sesionSoporte.create({
      data: { empresaId, usuarioMogaId, motivo },
    });

    await this.audit.log({
      empresaId,
      usuarioId: usuarioMogaId,
      accion: 'soporte.sesion_iniciada',
      entidad: 'SesionSoporte',
      entidadId: sesion.id,
      motivo,
    });

    return sesion;
  }

  async finalizar(sesionId: string, usuarioMogaId: string) {
    const sesion = await this.prisma.sesionSoporte.findUnique({ where: { id: sesionId } });
    if (!sesion || sesion.usuarioMogaId !== usuarioMogaId) throw new NotFoundException('Sesión de soporte no encontrada.');
    if (sesion.finalizadaEn) throw new BadRequestException('Esta sesión ya fue finalizada.');

    const actualizada = await this.prisma.sesionSoporte.update({
      where: { id: sesionId },
      data: { finalizadaEn: new Date() },
    });

    await this.audit.log({
      empresaId: sesion.empresaId,
      usuarioId: usuarioMogaId,
      accion: 'soporte.sesion_finalizada',
      entidad: 'SesionSoporte',
      entidadId: sesionId,
    });

    return actualizada;
  }

  async sesionActiva(empresaId: string, usuarioMogaId: string) {
    return this.prisma.sesionSoporte.findFirst({ where: { empresaId, usuarioMogaId, finalizadaEn: null } });
  }

  async historial() {
    return this.prisma.sesionSoporte.findMany({
      include: { empresa: { select: { nombreComercial: true } }, usuarioMoga: { select: { nombre: true } } },
      orderBy: { iniciadaEn: 'desc' },
      take: 100,
    });
  }

  async resumen(empresaId: string) {
    const empresa = await this.prisma.empresa.findUnique({
      where: { id: empresaId },
      include: { sucursales: true, suscripcion: { include: { plan: true } } },
    });
    if (!empresa) throw new NotFoundException('Empresa no encontrada.');

    const sucursalIds = empresa.sucursales.map((s) => s.id);
    const hoy = new Date(new Date().setHours(0, 0, 0, 0));

    const [totalUsuarios, cajasAbiertas, ventasHoy, ultimaAuditoria] = await Promise.all([
      this.prisma.usuarioEmpresa.count({ where: { empresaId } }),
      this.prisma.turnoCaja.count({ where: { estado: 'ABIERTO', caja: { sucursalId: { in: sucursalIds } } } }),
      this.prisma.pagoVenta.aggregate({
        _sum: { total: true },
        _count: true,
        where: { createdAt: { gte: hoy }, comanda: { sucursalId: { in: sucursalIds } } },
      }),
      this.prisma.auditoria.findMany({ where: { empresaId }, orderBy: { createdAt: 'desc' }, take: 15 }),
    ]);

    return {
      empresa: {
        id: empresa.id,
        nombreComercial: empresa.nombreComercial,
        estado: empresa.estado,
        plan: empresa.suscripcion?.plan.nombre ?? null,
      },
      totalSucursales: empresa.sucursales.length,
      totalUsuarios,
      cajasAbiertas,
      ventasHoy: Number(ventasHoy._sum.total ?? 0),
      pedidosHoy: ventasHoy._count,
      auditoriaReciente: ultimaAuditoria,
    };
  }
}
