import { ForbiddenException } from '@nestjs/common';
import { JwtPayload } from './auth-context';

/** Narrows a JwtPayload to the "empresa" variant. TenantActiveGuard already
 * guarantees this on every /app/* route — this just satisfies TypeScript. */
export function assertEmpresaUser(user: JwtPayload): Extract<JwtPayload, { tipo: 'empresa' }> {
  if (user.tipo !== 'empresa') {
    throw new ForbiddenException('Ruta exclusiva para usuarios de empresa.');
  }
  return user;
}
