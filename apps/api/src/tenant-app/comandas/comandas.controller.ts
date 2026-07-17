import { Body, Controller, Delete, ForbiddenException, Get, Param, Patch, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { TenantRlsInterceptor } from '../../common/tenant-db/tenant-rls.interceptor';
import { ComandasService } from './comandas.service';
import { CreateComandaDto } from './dto/create-comanda.dto';
import { AddItemDto } from './dto/add-item.dto';
import { CancelarItemDto } from './dto/cancelar-item.dto';
import { CobrarComandaDto } from './dto/cobrar-comanda.dto';
import { CobrarParcialDto } from './dto/cobrar-parcial.dto';
import { AplicarDescuentoDto } from './dto/aplicar-descuento.dto';
import { CambiarMesaDto } from './dto/cambiar-mesa.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantActiveGuard } from '../../common/guards/tenant-active.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/types/auth-context';
import { assertEmpresaUser } from '../../common/types/assert-empresa-user';

@UseGuards(JwtAuthGuard, TenantActiveGuard, PermissionsGuard)
@UseInterceptors(TenantRlsInterceptor)
@Controller('app/comandas')
export class ComandasController {
  constructor(private service: ComandasService) {}

  @Get()
  activas(@CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.activas(user.sucursalId);
  }

  @Get('autorizadores')
  autorizadores(@CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    return this.service.autorizadores(user.empresaId);
  }

  @RequirePermission('comanda.crear')
  @Post()
  crear(@Body() dto: CreateComandaDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.crear(user.empresaId, user.sucursalId, user.sub, dto);
  }

  @RequirePermission('comanda.crear')
  @Post(':id/items')
  agregarItem(@Param('id') id: string, @Body() dto: AddItemDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.agregarItem(user.empresaId, user.sucursalId, id, dto);
  }

  @RequirePermission('comanda.crear')
  @Delete(':id/items/:itemId')
  quitarItem(@Param('id') id: string, @Param('itemId') itemId: string, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.quitarItem(user.empresaId, user.sucursalId, id, itemId);
  }

  @RequirePermission('comanda.crear')
  @Patch(':id/mesa')
  cambiarMesa(@Param('id') id: string, @Body() dto: CambiarMesaDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.cambiarMesa(user.empresaId, user.sucursalId, id, dto);
  }

  @RequirePermission('comanda.crear')
  @Post(':id/enviar-cocina')
  enviarCocina(@Param('id') id: string, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.enviarCocina(user.empresaId, user.sucursalId, id);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post(':id/cancelar-producto')
  cancelarItem(@Param('id') id: string, @Body() dto: CancelarItemDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.cancelarItem(user.empresaId, user.sucursalId, user.sub, id, dto);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post(':id/descuento')
  aplicarDescuento(@Param('id') id: string, @Body() dto: AplicarDescuentoDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.aplicarDescuento(user.empresaId, user.sucursalId, user.sub, id, dto);
  }

  @RequirePermission('comanda.cobrar')
  @Post(':id/cobrar')
  cobrar(@Param('id') id: string, @Body() dto: CobrarComandaDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.cobrar(user.empresaId, user.sucursalId, user.sub, id, dto);
  }

  @RequirePermission('comanda.cobrar')
  @Post(':id/cobrar-parcial')
  cobrarParcial(@Param('id') id: string, @Body() dto: CobrarParcialDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.service.cobrarParcial(user.empresaId, user.sucursalId, user.sub, id, dto);
  }
}
