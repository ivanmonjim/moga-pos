/**
 * Shape of the JWT payload. This is the ONLY source of truth for
 * empresaId / sucursalId on the backend — never read these from
 * request body, query string, or route params.
 */
export type JwtPayload =
  | {
      sub: string;
      tipo: 'moga';
      rol: 'SUPERADMIN_MOGA' | 'SOPORTE_MOGA';
    }
  | {
      sub: string;
      tipo: 'empresa';
      empresaId: string;
      sucursalId: string | null;
      rolId: string;
      rolClave: string | null;
      permisos: string[];
    };

export type AuthenticatedUser = JwtPayload;
