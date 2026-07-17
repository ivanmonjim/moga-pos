import { Controller, ForbiddenException, Get, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { EstadisticasService, Periodo } from './estadisticas.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantActiveGuard } from '../../common/guards/tenant-active.guard';
import { TenantRlsInterceptor } from '../../common/tenant-db/tenant-rls.interceptor';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/types/auth-context';
import { assertEmpresaUser } from '../../common/types/assert-empresa-user';

@UseGuards(JwtAuthGuard, TenantActiveGuard, PermissionsGuard)
@UseInterceptors(TenantRlsInterceptor)
@RequirePermission('reporte.ver_financiero')
@Controller('app/estadisticas')
export class EstadisticasController {
  constructor(private service: EstadisticasService) {}

  @Get()
  async resumen(
    @CurrentUser() rawUser: JwtPayload,
    @Query('periodo') periodo: Periodo = 'HOY',
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('cajaId') cajaId?: string,
    @Query('usuarioId') usuarioId?: string,
  ) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.resumen(user.sucursalId, { periodo, desde, hasta, cajaId, usuarioId });
  }
}
