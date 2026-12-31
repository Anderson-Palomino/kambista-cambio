import { ApiProperty } from '@nestjs/swagger';
import type { TipoCambioRespuesta } from '../application/consultar-tipo-cambio';

export class TipoCambioDoc implements TipoCambioRespuesta {
  @ApiProperty({ example: 3.733, description: 'Se usa de PEN a USD' })
  compra!: number;

  @ApiProperty({ example: 3.739, description: 'Se usa de USD a PEN' })
  venta!: number;

  @ApiProperty({ example: '2024-01-18', description: 'Día que informa SUNAT' })
  fecha!: string;
}
