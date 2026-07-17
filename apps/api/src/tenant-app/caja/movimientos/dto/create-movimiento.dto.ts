import { IsIn, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CreateMovimientoDto {
  @IsIn(['ENTRADA', 'RETIRO', 'PAGO_PROVEEDOR', 'DEVOLUCION', 'PROPINA_RETIRADA', 'AJUSTE'])
  tipo!: 'ENTRADA' | 'RETIRO' | 'PAGO_PROVEEDOR' | 'DEVOLUCION' | 'PROPINA_RETIRADA' | 'AJUSTE';

  @IsNumber()
  @Min(0.01)
  monto!: number;

  @IsString()
  @MinLength(3)
  motivo!: string;

  @IsOptional()
  @IsString()
  evidenciaUrl?: string;
}
