import Decimal from 'decimal.js';

export type Moneda = 'USD' | 'PEN';

export const MONEDAS: Record<Moneda, { nombre: string; singular: string; simbolo: string }> = {
  PEN: { nombre: 'Soles', singular: 'sol', simbolo: 'S/' },
  USD: { nombre: 'Dólares', singular: 'dólar', simbolo: 'US$' },
};

const MONTO_MAXIMO = new Decimal('9999999.99');
const SIMBOLO_INICIAL = /^(S\/\.?|US\$|\$)\s*/i;
/** Dígitos con o sin comas de miles bien puestas, y punto decimal. */
const FORMATO_MONTO = /^(?=.*\d)([1-9]\d{0,2}(,\d{3})+|\d*)(\.\d*)?$/;

export function validarMonto(texto: string): { monto: Decimal } | { error: string } {
  const limpio = texto.trim().replace(SIMBOLO_INICIAL, '');
  if (!limpio) return { error: 'Ingresa un monto' };
  // "1.000,50" se rechaza: adivinar qué quiso decir podría cambiar el monto.
  if (!FORMATO_MONTO.test(limpio)) return { error: 'Escribe el monto como 1,000.50' };

  // Se cuentan en el texto: Decimal descarta los ceros finales y "1.000" pasaría como 1.
  if (/\.\d{3,}$/.test(limpio)) return { error: 'Usa como máximo 2 decimales' };

  const monto = new Decimal(`0${limpio.replaceAll(',', '')}`);
  if (monto.isZero()) return { error: 'El monto debe ser mayor a cero' };
  if (monto.greaterThan(MONTO_MAXIMO)) return { error: 'El monto máximo es 9,999,999.99' };
  return { monto };
}

/** Misma fórmula y redondeo que la API. Es referencial: el monto definitivo lo calcula ella. */
export function cotizar(
  monto: Decimal,
  origen: Moneda,
  tipo: { compra: number; venta: number },
): { recibe: Decimal; tipoAplicado: number } {
  const vendeDolares = origen === 'USD';
  const tipoAplicado = vendeDolares ? tipo.venta : tipo.compra;
  const recibe = vendeDolares ? monto.times(tipoAplicado) : monto.dividedBy(tipoAplicado);
  return { recibe: recibe.toDecimalPlaces(2, Decimal.ROUND_HALF_UP), tipoAplicado };
}

export function formatearCifra(valor: Decimal | number): string {
  const [enteros, decimales] = new Decimal(valor).toFixed(2).split('.');
  return `${enteros.replace(/\B(?=(\d{3})+$)/g, ',')}.${decimales}`;
}

export function formatearMonto(valor: Decimal | number, moneda: Moneda): string {
  return `${MONEDAS[moneda].simbolo} ${formatearCifra(valor)}`;
}
