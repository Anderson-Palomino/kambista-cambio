import { IsIn, IsNumber, IsOptional, IsString } from 'class-validator';
import { MONEDAS, type Moneda } from '../../shared/domain/moneda';

const MENSAJE_MONEDA = `debe ser ${MONEDAS.join(' o ')}`;

/** Aquí se valida la forma; las reglas de negocio están en el dominio. */
export class CrearSolicitudDto {
  @IsIn(MONEDAS, { message: `La moneda de origen ${MENSAJE_MONEDA}` })
  monedaOrigen!: Moneda;

  @IsIn(MONEDAS, { message: `La moneda de destino ${MENSAJE_MONEDA}` })
  monedaDestino!: Moneda;

  @IsNumber({}, { message: 'El monto debe ser un número' })
  monto!: number;
}

export class HistorialDto {
  @IsString({ message: 'startDate es obligatorio, con formato YYYY-MM-DD' })
  startDate!: string;

  @IsString({ message: 'endDate es obligatorio, con formato YYYY-MM-DD' })
  endDate!: string;

  @IsOptional()
  @IsString({ message: 'userId debe ser un texto' })
  userId?: string;
}
