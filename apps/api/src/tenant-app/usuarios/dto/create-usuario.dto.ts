import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateUsuarioDto {
  @IsString() @MinLength(2) nombre!: string;
  @IsEmail() email!: string;
  @IsString() @MinLength(6) password!: string;
  @IsOptional() @IsString() pin?: string;
  @IsString() rolId!: string;
  @IsOptional() @IsString() sucursalId?: string;
}
