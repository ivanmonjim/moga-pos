import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

class CreatePlanDto {
  @IsString() @MinLength(2) nombre!: string;
  @IsNumber() @Min(0) precioMensual!: number;
  @IsInt() @Min(1) maxSucursales!: number;
  @IsInt() @Min(1) maxUsuarios!: number;
  @IsInt() @Min(1) maxCajas!: number;
}

class UpdatePlanDto {
  @IsOptional() @IsString() nombre?: string;
  @IsOptional() @IsNumber() @Min(0) precioMensual?: number;
  @IsOptional() @IsInt() @Min(1) maxSucursales?: number;
  @IsOptional() @IsInt() @Min(1) maxUsuarios?: number;
  @IsOptional() @IsInt() @Min(1) maxCajas?: number;
  @IsOptional() @IsBoolean() activo?: boolean;
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERADMIN_MOGA', 'SOPORTE_MOGA')
@Controller('moga/planes')
export class PlanesController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list(@Query('soloActivos') soloActivos?: string) {
    return this.prisma.plan.findMany({
      where: soloActivos === 'true' ? { activo: true } : undefined,
      orderBy: { precioMensual: 'asc' },
    });
  }

  @Roles('SUPERADMIN_MOGA')
  @Post()
  create(@Body() dto: CreatePlanDto) {
    return this.prisma.plan.create({ data: dto });
  }

  @Roles('SUPERADMIN_MOGA')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePlanDto) {
    return this.prisma.plan.update({ where: { id }, data: dto });
  }
}
