import { Body, Controller, Get, Param, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { TurnosService } from './turnos.service';
import { AbrirTurnoDto } from './dto/abrir-turno.dto';
import { CerrarTurnoDto } from './dto/cerrar-turno.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantActiveGuard } from '../../../common/guards/tenant-active.guard';
import { TenantRlsInterceptor } from '../../../common/tenant-db/tenant-rls.interceptor';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/auth-context';
import { assertEmpresaUser } from '../../../common/types/assert-empresa-user';
import { ForbiddenException } from '@nestjs/common';

@UseGuards(JwtAuthGuard, TenantActiveGuard, PermissionsGuard)
@UseInterceptors(TenantRlsInterceptor)
@Controller('app/caja/turnos')
export class TurnosController {
  constructor(private service: TurnosService) {}

  @Get('actual')
  actual(@CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.actual(user.empresaId, user.sucursalId);
  }

  @RequirePermission('reporte.ver_financiero')
  @Get('historial')
  historial(@CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.historial(user.sucursalId);
  }

  @RequirePermission('caja.abrir')
  @Post('abrir')
  abrir(@Body() dto: AbrirTurnoDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.abrir(user.empresaId, user.sucursalId, user.sub, dto);
  }

  @RequirePermission('caja.cerrar')
  @Post(':id/cerrar')
  cerrar(@Param('id') id: string, @Body() dto: CerrarTurnoDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.cerrar(user.empresaId, user.sucursalId, user.sub, id, dto);
  }
}
