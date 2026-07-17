import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class AbrirTurnoDto {
  @IsString()
  cajaId!: string;

  @IsNumber()
  @Min(0)
  fondoInicial!: number;

  @IsOptional()
  @IsString()
  observacion?: string;
}
