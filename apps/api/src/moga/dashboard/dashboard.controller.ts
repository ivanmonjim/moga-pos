import { Controller, Get, UseGuards } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERADMIN_MOGA', 'SOPORTE_MOGA')
@Controller('moga/dashboard')
export class DashboardController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async kpis() {
    const [activas, inactivas, prueba, canceladas, sucursales, usuarios, cajasAbiertas] = await Promise.all([
      this.prisma.empresa.count({ where: { estado: 'ACTIVA' } }),
      this.prisma.empresa.count({ where: { estado: 'INACTIVA' } }),
      this.prisma.empresa.count({ where: { estado: 'PRUEBA' } }),
      this.prisma.empresa.count({ where: { estado: 'CANCELADA' } }),
      this.prisma.sucursal.count(),
      this.prisma.usuarioEmpresa.count(),
      this.prisma.turnoCaja.count({ where: { estado: 'ABIERTO' } }),
    ]);

    const recientes = await this.prisma.empresa.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, nombreComercial: true, estado: true, createdAt: true },
    });

    return {
      empresasActivas: activas,
      empresasInactivas: inactivas,
      empresasPrueba: prueba,
      empresasCanceladas: canceladas,
      totalSucursales: sucursales,
      totalUsuarios: usuarios,
      cajasAbiertas,
      empresasRecientes: recientes,
    };
  }
}
