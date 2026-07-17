import { Controller, Get, UseGuards, UseInterceptors } from '@nestjs/common';
import { TenantDbContext } from '../../common/tenant-db/tenant-db.context';
import { TenantRlsInterceptor } from '../../common/tenant-db/tenant-rls.interceptor';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantActiveGuard } from '../../common/guards/tenant-active.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/types/auth-context';
import { assertEmpresaUser } from '../../common/types/assert-empresa-user';

@UseGuards(JwtAuthGuard, TenantActiveGuard)
@UseInterceptors(TenantRlsInterceptor)
@Controller('app/roles')
export class RolesController {
  constructor(private ctx: TenantDbContext) {}
  private get prisma() {
    return this.ctx.db;
  }

  @Get()
  async list(@CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    return this.prisma.rol.findMany({
      where: { OR: [{ empresaId: null }, { empresaId: user.empresaId }] },
      orderBy: { nombre: 'asc' },
    });
  }

  @Get('permisos')
  async permisos() {
    return this.prisma.permiso.findMany({ orderBy: { categoria: 'asc' } });
  }
}
