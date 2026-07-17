import { Type } from 'class-transformer';
import { IsDateString, IsEmail, IsIn, IsNumber, IsOptional, IsString, MinLength, ValidateNested } from 'class-validator';

class DatosEmpresaDto {
  @IsString() @MinLength(2) nombreComercial!: string;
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
  @IsOptional() @IsIn(['ACTIVA', 'INACTIVA', 'PRUEBA', 'CANCELADA']) estado?: string;
}

class DatosPropietarioDto {
  @IsString() @MinLength(2) nombre!: string;
  @IsEmail() email!: string;
  @IsOptional() @IsString() telefono?: string;
  @IsString() @MinLength(6) passwordTemporal!: string;
}

class ConfiguracionComercialDto {
  @IsString() planId!: string;
  @IsNumber() precioMensual!: number;
  @IsDateString() fechaInicio!: string;
  @IsDateString() fechaProximaRenovacion!: string;
  @IsOptional() @IsString() observacionesInternas?: string;
}

export class CreateEmpresaDto {
  @ValidateNested() @Type(() => DatosEmpresaDto)
  empresa!: DatosEmpresaDto;

  @ValidateNested() @Type(() => DatosPropietarioDto)
  propietario!: DatosPropietarioDto;

  @ValidateNested() @Type(() => ConfiguracionComercialDto)
  comercial!: ConfiguracionComercialDto;
}
