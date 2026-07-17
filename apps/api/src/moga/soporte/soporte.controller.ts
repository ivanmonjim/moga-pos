import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';
import { SoporteService } from './soporte.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/types/auth-context';

class IniciarSoporteDto {
  @IsString() @MinLength(3) motivo!: string;
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERADMIN_MOGA', 'SOPORTE_MOGA')
@Controller('moga/soporte')
export class SoporteController {
  constructor(private service: SoporteService) {}

  @Get('historial')
  historial() {
    return this.service.historial();
  }

  @Get(':empresaId/activa')
  activa(@Param('empresaId') empresaId: string, @CurrentUser() user: JwtPayload) {
    return this.service.sesionActiva(empresaId, user.sub);
  }

  @Get(':empresaId/resumen')
  resumen(@Param('empresaId') empresaId: string) {
    return this.service.resumen(empresaId);
  }

  @Post(':empresaId/iniciar')
  iniciar(@Param('empresaId') empresaId: string, @Body() dto: IniciarSoporteDto, @CurrentUser() user: JwtPayload) {
    return this.service.iniciar(empresaId, user.sub, dto.motivo);
  }

  @Post('sesiones/:sesionId/finalizar')
  finalizar(@Param('sesionId') sesionId: string, @CurrentUser() user: JwtPayload) {
    return this.service.finalizar(sesionId, user.sub);
  }
}
