import { BadRequestException, Body, Controller, ForbiddenException, Get, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';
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

class CreateCajaDto {
  @IsString() @MinLength(1) nombre!: string;
}

@UseGuards(JwtAuthGuard, TenantActiveGuard)
@UseInterceptors(TenantRlsInterceptor)
@Controller('app/caja/cajas')
export class CajasController {
  constructor(private ctx: TenantDbContext, private audit: AuditService) {}
  private get prisma() {
    return this.ctx.db;
  }

  @Get()
  async list(@CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');
    return this.prisma.caja.findMany({ where: { sucursalId: user.sucursalId, activo: true } });
  }

  @UseGuards(PermissionsGuard)
  @RequirePermission('administracion.acceder')
  @Post()
  async create(@Body() dto: CreateCajaDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    if (!user.sucursalId) throw new ForbiddenException('Usuario sin sucursal asignada.');

    const empresa = await this.prisma.empresa.findUnique({
      where: { id: user.empresaId },
      include: { suscripcion: { include: { plan: true } }, sucursales: { include: { cajas: true } } },
    });
    const maxCajas = empresa?.suscripcion?.plan.maxCajas ?? 1;
    const totalCajas = empresa?.sucursales.reduce((acc, s) => acc + s.cajas.length, 0) ?? 0;
    if (totalCajas >= maxCajas) {
      throw new BadRequestException(`El plan de tu empresa permite máximo ${maxCajas} caja(s).`);
    }

    const caja = await this.prisma.caja.create({ data: { sucursalId: user.sucursalId, nombre: dto.nombre } });

    await this.audit.log({
      empresaId: user.empresaId,
      sucursalId: user.sucursalId,
      usuarioId: user.sub,
      accion: 'caja.creada',
      entidad: 'Caja',
      entidadId: caja.id,
      valorNuevo: { nombre: dto.nombre },
    });

    return caja;
  }
}
