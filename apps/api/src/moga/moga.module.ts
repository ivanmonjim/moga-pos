import { Module } from '@nestjs/common';
import { EmpresasController } from './empresas/empresas.controller';
import { EmpresasService } from './empresas/empresas.service';
import { PlanesController } from './planes/planes.controller';
import { DashboardController } from './dashboard/dashboard.controller';
import { AuditoriaController } from './auditoria/auditoria.controller';
import { SoporteController } from './soporte/soporte.controller';
import { SoporteService } from './soporte/soporte.service';

@Module({
  controllers: [EmpresasController, PlanesController, DashboardController, AuditoriaController, SoporteController],
  providers: [EmpresasService, SoporteService],
})
export class MogaModule {}
