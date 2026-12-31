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

type MontoValidado = { monto: Decimal } | { error: string; monedaDistinta?: true };

export function validarMonto(texto: string, moneda: Moneda): MontoValidado {
  const recortado = texto.trim();
  const limpio = recortado.replace(SIMBOLO_INICIAL, '');
  if (!limpio) return { error: 'Ingresa un monto' };

  // "US$ 100" con soles elegidos no se toma como S/ 100: la persona debe decidir.
  const simbolo = SIMBOLO_INICIAL.exec(recortado)?.[0];
  if (simbolo) {
    const escrita: Moneda = simbolo.includes('$') ? 'USD' : 'PEN';
    if (escrita !== moneda) {
      const [enTexto, elegida] = [escrita, moneda].map((m) => MONEDAS[m].nombre.toLowerCase());
      return {
        error: `Escribiste un monto en ${enTexto}, pero elegiste ${elegida}. Revisa la moneda`,
        monedaDistinta: true,
      };
    }
  }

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
  const tipoAplicado = vendeDolares ? tipo.compra : tipo.venta;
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
