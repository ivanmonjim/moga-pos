import { IsOptional, IsString } from 'class-validator';

export class CambiarMesaDto {
  @IsOptional() @IsString() mesaId?: string;
}
