import { ApiProperty } from '@nestjs/swagger';
import { MONEDAS, type Moneda } from '../../shared/domain/moneda';
import type { SolicitudRespuesta } from '../application/solicitud-respuesta';

export class SolicitudDoc implements SolicitudRespuesta {
  @ApiProperty({ example: '6773f1c2a4b5c6d7e8f90123' })
  id!: string;

  @ApiProperty({ enum: MONEDAS, example: 'USD' })
  monedaOrigen!: Moneda;

  @ApiProperty({ enum: MONEDAS, example: 'PEN' })
  monedaDestino!: Moneda;

  @ApiProperty({ example: 100 })
  monto!: number;

  @ApiProperty({ example: 373.9, description: 'Redondeado a 2 decimales' })
  montoCambiado!: number;

  @ApiProperty({ example: 3.739, description: 'Venta de USD a PEN; compra de PEN a USD' })
  tipoCambio!: number;

  @ApiProperty({ example: '2026-12-30T15:00:00.000Z' })
  fecha!: string;
}
