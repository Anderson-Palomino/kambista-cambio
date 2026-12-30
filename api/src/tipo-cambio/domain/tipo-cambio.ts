import Decimal from 'decimal.js';
import { TipoCambioInvalidoError } from './errores';

export interface DatosTipoCambio {
  compra: Decimal;
  venta: Decimal;
  origen: string;
  /** Día al que corresponde el tipo de cambio según SUNAT (YYYY-MM-DD). */
  fecha: string;
}

export class TipoCambio {
  private constructor(
    readonly compra: Decimal,
    readonly venta: Decimal,
    readonly origen: string,
    readonly fecha: string,
    readonly obtenidoEn: Date,
  ) {}

  static crear(datos: DatosTipoCambio & { obtenidoEn: Date }): TipoCambio {
    if (!esPositivo(datos.compra) || !esPositivo(datos.venta)) throw new TipoCambioInvalidoError();
    return new TipoCambio(datos.compra, datos.venta, datos.origen, datos.fecha, datos.obtenidoEn);
  }
}

function esPositivo(valor: Decimal): boolean {
  return valor.isFinite() && valor.greaterThan(0);
}
