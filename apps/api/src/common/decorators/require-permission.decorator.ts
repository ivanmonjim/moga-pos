import { SetMetadata } from '@nestjs/common';

export const PERMISSION_KEY = 'requiredPermission';

/** Restricts a route to users whose resolved role grants this permission key (e.g. "caja.abrir"). */
export const RequirePermission = (permission: string) => SetMetadata(PERMISSION_KEY, permission);
