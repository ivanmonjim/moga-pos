import { Type } from 'class-transformer';
import { IsArray, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';

class ExtraSeleccionadoDto {
  @IsString() nombre!: string;
}

export class AddItemDto {
  @IsString() productoId!: string;
  @IsOptional() @IsString() varianteId?: string;

  @IsInt() @Min(1) cantidad!: number;

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ExtraSeleccionadoDto)
  extras?: ExtraSeleccionadoDto[];

  @IsOptional() @IsArray() @IsString({ each: true })
  observaciones?: string[];
}
