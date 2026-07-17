import { IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CancelarItemDto {
  @IsString() detalleComandaId!: string;
  @IsInt() @Min(1) cantidad!: number;
  @IsString() @MinLength(3) motivo!: string;

  @IsString() autorizadoPorId!: string;
  @IsOptional() @IsString() autorizadoPorPassword?: string;
  @IsOptional() @IsString() autorizadoPorPin?: string;
}
