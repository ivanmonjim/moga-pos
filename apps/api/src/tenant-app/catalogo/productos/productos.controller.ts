import { Body, Controller, Get, Param, Patch, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { ProductosService } from './productos.service';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantActiveGuard } from '../../../common/guards/tenant-active.guard';
import { TenantRlsInterceptor } from '../../../common/tenant-db/tenant-rls.interceptor';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/auth-context';
import { assertEmpresaUser } from '../../../common/types/assert-empresa-user';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator';

@UseGuards(JwtAuthGuard, TenantActiveGuard)
@UseInterceptors(TenantRlsInterceptor)
@Controller('app/catalogo/productos')
export class ProductosController {
  constructor(private service: ProductosService) {}

  @Get()
  list(@CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    return this.service.list(user.empresaId, user.sucursalId);
  }

  @UseGuards(PermissionsGuard)
  @RequirePermission('administracion.acceder')
  @Post()
  create(@Body() dto: CreateProductoDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    return this.service.create(user.empresaId, user.sucursalId, dto);
  }

  @UseGuards(PermissionsGuard)
  @RequirePermission('administracion.acceder')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProductoDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    return this.service.update(user.empresaId, id, dto);
  }
}
