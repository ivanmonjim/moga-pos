import { IsIn, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class AplicarDescuentoDto {
  @IsIn(['PORCENTAJE', 'MONTO'])
  tipo!: 'PORCENTAJE' | 'MONTO';

  @IsNumber() @Min(0.01)
  valor!: number;

  @IsString() @MinLength(3)
  motivo!: string;

  @IsString()
  autorizadoPorId!: string;

  @IsOptional() @IsString() autorizadoPorPassword?: string;
  @IsOptional() @IsString() autorizadoPorPin?: string;
}
