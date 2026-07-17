import { CallHandler, ExecutionContext, ForbiddenException, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, from, firstValueFrom } from 'rxjs';
import { TenantPrismaService } from '../../prisma/prisma-tenant.service';
import { TenantDbContext, TenantTx } from './tenant-db.context';

/**
 * Envuelve toda la request de /app/* en una única transacción de
 * PostgreSQL, ejecutada con el rol de bajo privilegio "tenant_app". Antes
 * de llamar al controlador, fija la variable de sesión app.empresa_id —
 * las políticas de RLS creadas en la migración usan esa variable para
 * decidir qué filas son visibles. Si algo falla, la transacción entera se
 * revierte: no quedan escrituras a medias.
 */
@Injectable()
export class TenantRlsInterceptor implements NestInterceptor {
  constructor(private tenantPrisma: TenantPrismaService, private ctx: TenantDbContext) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const empresaId: string | undefined = request.tenant?.empresaId ?? request.user?.empresaId;

    if (!empresaId) {
      throw new ForbiddenException('No se pudo resolver la empresa para esta petición.');
    }

    const resultPromise = this.tenantPrisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.empresa_id', ${empresaId}, true)`;
        return this.ctx.run(tx as TenantTx, () => firstValueFrom(next.handle()));
      },
      { timeout: 15_000, maxWait: 5_000 },
    );

    return from(resultPromise);
  }
}
