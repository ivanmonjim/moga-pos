import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Cliente Prisma independiente conectado como el rol de PostgreSQL
 * "tenant_app" (sin BYPASSRLS). Todas las consultas de /app/* pasan por
 * aquí dentro de una transacción — nunca se usa directo, siempre a través
 * de TenantDbContext dentro de TenantRlsInterceptor.
 */
@Injectable()
export class TenantPrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({ datasources: { db: { url: process.env.TENANT_DATABASE_URL } } });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
