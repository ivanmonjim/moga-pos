import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNumber, IsOptional, IsString, MinLength, ValidateNested } from 'class-validator';

class VarianteDto {
  @IsString() nombre!: string;
  @IsNumber() precioExtra!: number;
}

class ExtraDto {
  @IsString() nombre!: string;
  @IsNumber() precioExtra!: number;
}

export class CreateProductoDto {
  @IsString() categoriaId!: string;
  @IsString() @MinLength(1) nombre!: string;
  @IsOptional() @IsString() descripcion?: string;
  @IsOptional() @IsString() imagenUrl?: string;
  @IsNumber() precio!: number;
  @IsOptional() @IsNumber() impuestoPct?: number;
  @IsOptional() @IsString() codigoInterno?: string;
  @IsOptional() @IsInt() tiempoPrepMin?: number;

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => VarianteDto)
  variantes?: VarianteDto[];

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ExtraDto)
  extras?: ExtraDto[];
}
