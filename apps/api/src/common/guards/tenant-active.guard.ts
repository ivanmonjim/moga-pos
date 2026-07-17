import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtPayload } from '../types/auth-context';

/**
 * Runs on every /app/* request (except auth). Re-checks empresa/sucursal
 * status straight from the database on every request — a JWT issued while
 * the company was ACTIVA must stop working the moment MOGA deactivates it,
 * without waiting for the token to expire.
 */
@Injectable()
export class TenantActiveGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtPayload | undefined;
    if (!user || user.tipo !== 'empresa') {
      throw new ForbiddenException('Sesión inválida.');
    }

    const empresa = await this.prisma.empresa.findUnique({
      where: { id: user.empresaId },
      select: { id: true, estado: true },
    });
    if (!empresa || empresa.estado !== 'ACTIVA') {
      throw new ForbiddenException('La empresa no está activa. Contacta a MOGA para reactivarla.');
    }

    if (user.sucursalId) {
      const sucursal = await this.prisma.sucursal.findUnique({
        where: { id: user.sucursalId },
        select: { id: true, activo: true, empresaId: true },
      });
      if (!sucursal || !sucursal.activo || sucursal.empresaId !== user.empresaId) {
        throw new ForbiddenException('La sucursal no está activa.');
      }
    }

    request.tenant = { empresaId: user.empresaId, sucursalId: user.sucursalId };
    return true;
  }
}
