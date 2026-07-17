import { Body, Controller, Get, Param, Patch, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { IsInt, IsOptional, IsString, MinLength } from 'class-validator';
import { TenantDbContext } from '../../common/tenant-db/tenant-db.context';
import { TenantRlsInterceptor } from '../../common/tenant-db/tenant-rls.interceptor';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantActiveGuard } from '../../common/guards/tenant-active.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/types/auth-context';
import { assertEmpresaUser } from '../../common/types/assert-empresa-user';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

class CreateMesaDto {
  @IsString() @MinLength(1) nombre!: string;
  @IsOptional() @IsInt() capacidad?: number;
}

@UseGuards(JwtAuthGuard, TenantActiveGuard)
@UseInterceptors(TenantRlsInterceptor)
@Controller('app/mesas')
export class MesasController {
  constructor(private ctx: TenantDbContext) {}
  private get prisma() {
    return this.ctx.db;
  }

  @Get()
  async list(@CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) return [];
    return this.prisma.mesa.findMany({ where: { sucursalId: user.sucursalId, activo: true } });
  }

  @UseGuards(PermissionsGuard)
  @RequirePermission('administracion.acceder')
  @Post()
  async create(@Body() dto: CreateMesaDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new Error('Usuario sin sucursal asignada.');
    return this.prisma.mesa.create({ data: { sucursalId: user.sucursalId, nombre: dto.nombre, capacidad: dto.capacidad } });
  }

  @Patch(':id/estado')
  async cambiarEstado(@Param('id') id: string, @Body('estado') estado: 'LIBRE' | 'OCUPADA' | 'RESERVADA') {
    return this.prisma.mesa.update({ where: { id }, data: { estado } });
  }
}
