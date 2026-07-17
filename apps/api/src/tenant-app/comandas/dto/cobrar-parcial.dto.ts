import { IsIn, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class CobrarParcialDto {
  @IsIn(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'MIXTO'])
  metodoPago!: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO';

  /** Monto de esta parte de la cuenta (no el total de la comanda). */
  @IsNumber() @Min(0.01)
  monto!: number;

  @IsOptional() @IsNumber() @Min(0) montoRecibido?: number;
  @IsOptional() @IsNumber() @Min(0) montoEfectivoMixto?: number;
  @IsOptional() @IsNumber() @Min(0) montoNoEfectivoMixto?: number;

  @IsString() @MinLength(8)
  idempotencyKey!: string;
}
