import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpdateUsuarioDto {
  @IsOptional() @IsString() nombre?: string;
  @IsOptional() @IsString() rolId?: string;
  @IsOptional() @IsString() sucursalId?: string;
  @IsOptional() @IsBoolean() activo?: boolean;
}
