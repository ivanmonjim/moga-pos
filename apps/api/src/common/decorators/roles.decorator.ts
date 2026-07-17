import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/** Restricts a route to a set of roles (checked against the JWT payload). */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
