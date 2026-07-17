import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { TenantDbModule } from './common/tenant-db/tenant-db.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { MogaModule } from './moga/moga.module';
import { TenantAppModule } from './tenant-app/tenant-app.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Límite general: 100 peticiones/minuto por IP. Rutas sensibles
    // (login, cobro) usan @Throttle para un límite más estricto.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    TenantDbModule,
    AuditModule,
    AuthModule,
    MogaModule,
    TenantAppModule,
  ],
  providers: [
    // Rate limiting corre antes que la autenticación para frenar abuso no autenticado.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // Autenticación global — cada ruta exige JWT salvo que use @Public().
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}
