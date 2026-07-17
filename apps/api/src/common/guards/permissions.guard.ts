import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSION_KEY } from '../decorators/require-permission.decorator';
import { JwtPayload } from '../types/auth-context';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string>(PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) return true;

    const user = context.switchToHttp().getRequest().user as JwtPayload | undefined;
    if (!user || user.tipo !== 'empresa') {
      throw new ForbiddenException('Este permiso solo aplica a usuarios de empresa.');
    }
    if (!user.permisos.includes(required)) {
      throw new ForbiddenException(`Falta el permiso requerido: ${required}`);
    }
    return true;
  }
}
