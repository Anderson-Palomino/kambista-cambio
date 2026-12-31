import Decimal from 'decimal.js';
import { Types } from 'mongoose';

/** Decimal128 guarda el número exacto; un Number de Mongo sería float. */
export function aDecimal128(valor: Decimal): Types.Decimal128 {
  return Types.Decimal128.fromString(valor.toFixed());
}

export function desdeDecimal128(valor: Types.Decimal128): Decimal {
  return new Decimal(valor.toString());
}
