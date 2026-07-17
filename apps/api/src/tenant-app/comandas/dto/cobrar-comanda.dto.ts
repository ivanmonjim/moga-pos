import { IsIn, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CobrarComandaDto {
  @IsIn(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'MIXTO', 'CORTESIA'])
  metodoPago!: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO' | 'CORTESIA';

  @IsOptional() @IsNumber() @Min(0) montoRecibido?: number;
  @IsOptional() @IsNumber() @Min(0) montoEfectivoMixto?: number;
  @IsOptional() @IsNumber() @Min(0) montoNoEfectivoMixto?: number;
  @IsOptional() @IsNumber() @Min(0) propina?: number;

  @IsOptional() @IsString() motivoCortesia?: string;
  @IsOptional() @IsString() autorizadoPorId?: string;
  @IsOptional() @IsString() autorizadoPorPassword?: string;
  @IsOptional() @IsString() autorizadoPorPin?: string;

  /** Generado por el cliente (uuid) para que un doble clic o un reintento de red no duplique el cobro. */
  @IsString() @MinLength(8)
  idempotencyKey!: string;
}
