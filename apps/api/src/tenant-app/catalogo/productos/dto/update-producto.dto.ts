import { IsBoolean, IsInt, IsNumber, IsOptional, IsString } from 'class-validator';

export class UpdateProductoDto {
  @IsOptional() @IsString() categoriaId?: string;
  @IsOptional() @IsString() nombre?: string;
  @IsOptional() @IsString() descripcion?: string;
  @IsOptional() @IsString() imagenUrl?: string;
  @IsOptional() @IsNumber() precio?: number;
  @IsOptional() @IsNumber() impuestoPct?: number;
  @IsOptional() @IsString() codigoInterno?: string;
  @IsOptional() @IsInt() tiempoPrepMin?: number;
  @IsOptional() @IsBoolean() disponible?: boolean;
  @IsOptional() @IsBoolean() agotado?: boolean;
  @IsOptional() @IsBoolean() activo?: boolean;
}
