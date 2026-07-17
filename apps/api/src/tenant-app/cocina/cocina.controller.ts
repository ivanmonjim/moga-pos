import { Body, Controller, ForbiddenException, Get, NotFoundException, Param, Patch, UseGuards, UseInterceptors } from '@nestjs/common';
import { IsIn } from 'class-validator';
import { TenantDbContext } from '../../common/tenant-db/tenant-db.context';
import { TenantRlsInterceptor } from '../../common/tenant-db/tenant-rls.interceptor';
import { AuditService } from '../../audit/audit.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantActiveGuard } from '../../common/guards/tenant-active.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/types/auth-context';
import { assertEmpresaUser } from '../../common/types/assert-empresa-user';

class CambiarEstadoCocinaDto {
  @IsIn(['EN_PREPARACION', 'LISTA', 'ENTREGADA'])
  estado!: 'EN_PREPARACION' | 'LISTA' | 'ENTREGADA';
}

@UseGuards(JwtAuthGuard, TenantActiveGuard, PermissionsGuard)
@UseInterceptors(TenantRlsInterceptor)
@RequirePermission('cocina.cambiar_estado')
@Controller('app/cocina')
export class CocinaController {
  constructor(private ctx: TenantDbContext, private audit: AuditService) {}
  private get prisma() {
    return this.ctx.db;
  }

  @Get('comandas')
  async pendientes(@CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.prisma.comanda.findMany({
      where: { sucursalId: user.sucursalId, estado: { in: ['ENVIADA_COCINA', 'EN_PREPARACION', 'LISTA'] } },
      include: { mesa: true, detalles: { include: { producto: true, observaciones: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  @Patch('comandas/:id/estado')
  async cambiarEstado(@Param('id') id: string, @Body() dto: CambiarEstadoCocinaDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');

    const comanda = await this.prisma.comanda.findUnique({ where: { id } });
    if (!comanda || comanda.sucursalId !== user.sucursalId) throw new NotFoundException('Comanda no encontrada.');

    const actualizada = await this.prisma.comanda.update({ where: { id }, data: { estado: dto.estado } });

    await this.audit.log({
      empresaId: user.empresaId,
      sucursalId: user.sucursalId,
      usuarioId: user.sub,
      accion: 'cocina.estado_cambiado',
      entidad: 'Comanda',
      entidadId: id,
      valorAnterior: { estado: comanda.estado },
      valorNuevo: { estado: dto.estado },
    });

    return actualizada;
  }
}
