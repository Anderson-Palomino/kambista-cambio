import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional, IsString } from 'class-validator';
import { MONEDAS, type Moneda } from '../../shared/domain/moneda';

const MENSAJE_MONEDA = `debe ser ${MONEDAS.join(' o ')}`;

/** Aquí se valida la forma; las reglas de negocio están en el dominio. */
export class CrearSolicitudDto {
  @ApiProperty({ enum: MONEDAS, example: 'USD' })
  @IsIn(MONEDAS, { message: `La moneda de origen ${MENSAJE_MONEDA}` })
  monedaOrigen!: Moneda;

  @ApiProperty({ enum: MONEDAS, example: 'PEN' })
  @IsIn(MONEDAS, { message: `La moneda de destino ${MENSAJE_MONEDA}` })
  monedaDestino!: Moneda;

  @ApiProperty({ example: 100, description: 'Entre 0.01 y 9,999,999.99, con 2 decimales' })
  @IsNumber({}, { message: 'El monto debe ser un número' })
  monto!: number;
}

export class HistorialDto {
  @ApiProperty({ example: '2026-12-01', description: 'Primer día, en hora de Lima' })
  @IsString({ message: 'startDate es obligatorio, con formato YYYY-MM-DD' })
  startDate!: string;

  @ApiProperty({ example: '2026-12-31', description: 'Último día, incluido completo' })
  @IsString({ message: 'endDate es obligatorio, con formato YYYY-MM-DD' })
  endDate!: string;

  @ApiPropertyOptional({ description: 'Solo tiene efecto para un admin' })
  @IsOptional()
  @IsString({ message: 'userId debe ser un texto' })
  userId?: string;
}
