import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { MONEDAS, type Moneda } from '../../shared/domain/moneda';

const MENSAJE_MONEDA = `debe ser ${MONEDAS.join(' o ')}`;

const PAGINA_MAXIMA = 100_000;
const LIMITE_MAXIMO = 100;
const LIMITE_POR_DEFECTO = 20;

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

  @ApiPropertyOptional({ type: 'integer', minimum: 1, description: 'Página, desde 1' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page debe ser un número entero' })
  @Min(1, { message: 'page debe ser 1 o más' })
  @Max(PAGINA_MAXIMA, { message: `page debe ser ${PAGINA_MAXIMA} o menos` })
  page?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: LIMITE_MAXIMO,
    description: `Operaciones por página. Si solo se envía page, son ${LIMITE_POR_DEFECTO}`,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit debe ser un número entero' })
  @Min(1, { message: 'limit debe ser 1 o más' })
  @Max(LIMITE_MAXIMO, { message: `limit debe ser ${LIMITE_MAXIMO} o menos` })
  limit?: number;

  /** Sin page ni limit se entrega todo el rango, como pide el enunciado. */
  get pagina() {
    if (this.page === undefined && this.limit === undefined) return undefined;
    return { numero: this.page ?? 1, tamano: this.limit ?? LIMITE_POR_DEFECTO };
  }
}
