import { IsIn, IsString, MinLength } from 'class-validator';

export class UpdateEstadoEmpresaDto {
  @IsIn(['ACTIVA', 'INACTIVA', 'PRUEBA', 'CANCELADA'])
  estado!: 'ACTIVA' | 'INACTIVA' | 'PRUEBA' | 'CANCELADA';

  @IsString()
  @MinLength(3)
  motivo!: string;
}
