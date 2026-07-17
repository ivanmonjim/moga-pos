import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

/** El cliente "de transacción" tiene los mismos .modelo.metodo() que un
 * PrismaClient normal, pero no expone $transaction/$connect/$disconnect. */
export type TenantTx = Omit<Prisma.TransactionClient, '$transaction' | '$connect' | '$disconnect' | '$on' | '$use' | '$extends'>;

/**
 * Expone, vía AsyncLocalStorage, el cliente Prisma (rol tenant_app) atado a
 * la transacción de la request actual — la misma transacción donde
 * TenantRlsInterceptor ya fijó app.empresa_id con SET LOCAL. Los servicios
 * de /app/* leen `ctx.db` en vez de inyectar el PrismaService global.
 */
@Injectable()
export class TenantDbContext {
  private readonly als = new AsyncLocalStorage<TenantTx>();

  run<T>(tx: TenantTx, fn: () => Promise<T>): Promise<T> {
    return this.als.run(tx, fn);
  }

  get db(): TenantTx {
    const tx = this.als.getStore();
    if (!tx) {
      throw new Error(
        'TenantDbContext.db se usó fuera de una request de /app/* con TenantRlsInterceptor — revisa que el controlador tenga @UseInterceptors(TenantRlsInterceptor).',
      );
    }
    return tx;
  }
}
