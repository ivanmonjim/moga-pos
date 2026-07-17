import { IsOptional, IsString } from 'class-validator';

export class VerifyAdminDto {
  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsString()
  pin?: string;
}
