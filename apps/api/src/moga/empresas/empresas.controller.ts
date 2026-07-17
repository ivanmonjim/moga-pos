import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';
import { EmpresasService } from './empresas.service';
import { CreateEmpresaDto } from './dto/create-empresa.dto';
import { UpdateEmpresaDto } from './dto/update-empresa.dto';
import { UpdateEstadoEmpresaDto } from './dto/update-estado-empresa.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/types/auth-context';

class CreateSucursalDto {
  @IsString() @MinLength(2) nombre!: string;
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERADMIN_MOGA', 'SOPORTE_MOGA')
@Controller('moga/empresas')
export class EmpresasController {
  constructor(private empresas: EmpresasService) {}

  @Get()
  list() {
    return this.empresas.list();
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.empresas.getById(id);
  }

  @Roles('SUPERADMIN_MOGA')
  @Post()
  create(@Body() dto: CreateEmpresaDto, @CurrentUser() user: JwtPayload) {
    return this.empresas.create(dto, user.sub);
  }

  @Roles('SUPERADMIN_MOGA')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateEmpresaDto, @CurrentUser() user: JwtPayload) {
    return this.empresas.update(id, dto, user.sub);
  }

  @Roles('SUPERADMIN_MOGA')
  @Patch(':id/estado')
  cambiarEstado(@Param('id') id: string, @Body() dto: UpdateEstadoEmpresaDto, @CurrentUser() user: JwtPayload) {
    return this.empresas.cambiarEstado(id, dto, user.sub);
  }

  @Roles('SUPERADMIN_MOGA')
  @Post(':id/sucursales')
  crearSucursal(@Param('id') id: string, @Body() dto: CreateSucursalDto, @CurrentUser() user: JwtPayload) {
    return this.empresas.crearSucursal(id, dto.nombre, user.sub);
  }

  @Roles('SUPERADMIN_MOGA')
  @Post(':id/usuarios/:usuarioId/reset-password')
  resetPassword(@Param('id') id: string, @Param('usuarioId') usuarioId: string, @CurrentUser() user: JwtPayload) {
    return this.empresas.resetPassword(id, usuarioId, user.sub);
  }
}
