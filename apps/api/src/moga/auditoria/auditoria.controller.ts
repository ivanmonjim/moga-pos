import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERADMIN_MOGA', 'SOPORTE_MOGA')
@Controller('moga/auditoria')
export class AuditoriaController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list(@Query('empresaId') empresaId?: string, @Query('accion') accion?: string) {
    return this.prisma.auditoria.findMany({
      where: {
        empresaId: empresaId || undefined,
        accion: accion ? { contains: accion } : undefined,
      },
      include: { empresa: { select: { nombreComercial: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }
}
