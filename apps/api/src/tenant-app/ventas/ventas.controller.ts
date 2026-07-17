import { Controller, ForbiddenException, Get, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { TenantDbContext } from '../../common/tenant-db/tenant-db.context';
import { TenantRlsInterceptor } from '../../common/tenant-db/tenant-rls.interceptor';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantActiveGuard } from '../../common/guards/tenant-active.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/types/auth-context';
import { assertEmpresaUser } from '../../common/types/assert-empresa-user';

@UseGuards(JwtAuthGuard, TenantActiveGuard, PermissionsGuard)
@UseInterceptors(TenantRlsInterceptor)
@RequirePermission('reporte.ver_financiero')
@Controller('app/ventas')
export class VentasController {
  constructor(private ctx: TenantDbContext) {}
  private get prisma() {
    return this.ctx.db;
  }

  @Get()
  async list(
    @CurrentUser() rawUser: JwtPayload,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');

    const inicio = desde ? new Date(desde) : new Date(new Date().setHours(0, 0, 0, 0));
    const fin = hasta ? new Date(hasta) : new Date(new Date().setHours(23, 59, 59, 999));

    return this.prisma.pagoVenta.findMany({
      where: { createdAt: { gte: inicio, lte: fin }, comanda: { sucursalId: user.sucursalId } },
      include: { metodoPago: true, usuario: { select: { nombre: true } }, comanda: { select: { numero: true, tipoPedido: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }
}
