import { Global, Module } from '@nestjs/common';
import { TenantPrismaService } from '../../prisma/prisma-tenant.service';
import { TenantDbContext } from './tenant-db.context';
import { TenantRlsInterceptor } from './tenant-rls.interceptor';

@Global()
@Module({
  providers: [TenantPrismaService, TenantDbContext, TenantRlsInterceptor],
  exports: [TenantPrismaService, TenantDbContext, TenantRlsInterceptor],
})
export class TenantDbModule {}
