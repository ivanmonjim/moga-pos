import { Body, Controller, Get, Param, Patch, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { CategoriasService } from './categorias.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantActiveGuard } from '../../../common/guards/tenant-active.guard';
import { TenantRlsInterceptor } from '../../../common/tenant-db/tenant-rls.interceptor';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/auth-context';
import { assertEmpresaUser } from '../../../common/types/assert-empresa-user';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator';
import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';

class CreateCategoriaDto {
  @IsString() @MinLength(1) nombre!: string;
  @IsOptional() @IsString() icono?: string;
  @IsOptional() @IsString() imagenUrl?: string;
}

class UpdateCategoriaDto {
  @IsOptional() @IsString() nombre?: string;
  @IsOptional() @IsString() icono?: string;
  @IsOptional() @IsString() imagenUrl?: string;
  @IsOptional() @IsBoolean() activo?: boolean;
  @IsOptional() orden?: number;
}

@UseGuards(JwtAuthGuard, TenantActiveGuard)
@UseInterceptors(TenantRlsInterceptor)
@Controller('app/catalogo/categorias')
export class CategoriasController {
  constructor(private service: CategoriasService) {}

  @Get()
  list(@CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    return this.service.list(user.empresaId, user.sucursalId);
  }

  @UseGuards(PermissionsGuard)
  @RequirePermission('administracion.acceder')
  @Post()
  create(@Body() dto: CreateCategoriaDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    return this.service.create(user.empresaId, user.sucursalId, dto);
  }

  @UseGuards(PermissionsGuard)
  @RequirePermission('administracion.acceder')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCategoriaDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    return this.service.update(user.empresaId, id, dto);
  }
}
