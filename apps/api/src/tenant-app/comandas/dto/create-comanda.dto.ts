import { IsIn, IsOptional, IsString } from 'class-validator';

export class CreateComandaDto {
  @IsOptional() @IsString() mesaId?: string;
  @IsOptional() @IsString() clienteNombre?: string;

  @IsIn(['MESA', 'LLEVAR', 'DOMICILIO', 'WHATSAPP', 'TELEFONO'])
  tipoPedido!: 'MESA' | 'LLEVAR' | 'DOMICILIO' | 'WHATSAPP' | 'TELEFONO';
}
