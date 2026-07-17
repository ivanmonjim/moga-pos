import { Body, Controller, ForbiddenException, NotFoundException, Param, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { TenantDbContext } from '../../../common/tenant-db/tenant-db.context';
import { TenantRlsInterceptor } from '../../../common/tenant-db/tenant-rls.interceptor';
import { AuditService } from '../../../audit/audit.service';
import { CreateMovimientoDto } from './dto/create-movimiento.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantActiveGuard } from '../../../common/guards/tenant-active.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/auth-context';
import { assertEmpresaUser } from '../../../common/types/assert-empresa-user';

@UseGuards(JwtAuthGuard, TenantActiveGuard)
@UseInterceptors(TenantRlsInterceptor)
@Controller('app/caja/turnos/:turnoId/movimientos')
export class MovimientosController {
  constructor(private ctx: TenantDbContext, private audit: AuditService) {}
  private get prisma() {
    return this.ctx.db;
  }

  @Post()
  async create(@Param('turnoId') turnoId: string, @Body() dto: CreateMovimientoDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    const turno = await this.prisma.turnoCaja.findUnique({ where: { id: turnoId }, include: { caja: true } });
    if (!turno || turno.caja.sucursalId !== user.sucursalId) throw new NotFoundException('Turno no encontrado.');
    if (turno.estado !== 'ABIERTO') throw new ForbiddenException('El turno ya está cerrado.');

    const movimiento = await this.prisma.movimientoCaja.create({
      data: {
        turnoId,
        tipo: dto.tipo,
        monto: dto.monto,
        motivo: dto.motivo,
        usuarioId: user.sub,
        evidenciaUrl: dto.evidenciaUrl,
      },
    });

    await this.audit.log({
      empresaId: user.empresaId,
      sucursalId: user.sucursalId,
      usuarioId: user.sub,
      accion: 'caja.movimiento_registrado',
      entidad: 'MovimientoCaja',
      entidadId: movimiento.id,
      valorNuevo: { tipo: dto.tipo, monto: dto.monto, motivo: dto.motivo },
    });

    return movimiento;
  }
}
