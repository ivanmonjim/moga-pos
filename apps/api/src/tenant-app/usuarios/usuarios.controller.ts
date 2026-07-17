import { Body, Controller, Get, Param, Patch, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { UsuariosService } from './usuarios.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantActiveGuard } from '../../common/guards/tenant-active.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/types/auth-context';
import { assertEmpresaUser } from '../../common/types/assert-empresa-user';
import { TenantRlsInterceptor } from '../../common/tenant-db/tenant-rls.interceptor';

@UseGuards(JwtAuthGuard, TenantActiveGuard, PermissionsGuard)
@UseInterceptors(TenantRlsInterceptor)
@RequirePermission('administracion.acceder')
@Controller('app/usuarios')
export class UsuariosController {
  constructor(private service: UsuariosService) {}

  @Get()
  list(@CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    return this.service.list(user.empresaId);
  }

  @Post()
  create(@Body() dto: CreateUsuarioDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    return this.service.create(user.empresaId, user.sub, dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateUsuarioDto, @CurrentUser() rawUser: JwtPayload) {
    const user = assertEmpresaUser(rawUser);
    return this.service.update(user.empresaId, id, user.sub, dto);
  }
}
