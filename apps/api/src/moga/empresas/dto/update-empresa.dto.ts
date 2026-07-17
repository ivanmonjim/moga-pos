import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateEmpresaDto {
  @IsOptional() @IsString() @MinLength(2) nombreComercial?: string;
  @IsOptional() @IsString() razonSocial?: string;
  @IsOptional() @IsString() giro?: string;
  @IsOptional() @IsString() telefono?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() direccion?: string;
  @IsOptional() @IsString() ciudad?: string;
  @IsOptional() @IsString() estadoGeo?: string;
  @IsOptional() @IsString() pais?: string;
  @IsOptional() @IsString() zonaHoraria?: string;
  @IsOptional() @IsString() moneda?: string;
  @IsOptional() @IsString() logoUrl?: string;
  @IsOptional() @IsString() observacionesInternas?: string;
}
