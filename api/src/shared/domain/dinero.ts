import Decimal from 'decimal.js';
import { MontoInvalidoError } from './errores-dinero';

const DECIMALES = 2;
const MONTO_MAXIMO = new Decimal('9999999.99');

/** Importe con 2 decimales exactos. Nunca se calcula con float. */
export class Dinero {
  private constructor(readonly valor: Decimal) {}

  /** Crea un importe ingresado por una persona y valida sus límites. */
  static crear(entrada: string | number): Dinero {
    const valor = leerDecimal(entrada);
    if (valor.lessThanOrEqualTo(0)) {
      throw new MontoInvalidoError('El monto debe ser mayor a cero');
    }
    if (valor.decimalPlaces() > DECIMALES) {
      throw new MontoInvalidoError('El monto admite como máximo 2 decimales');
    }
    if (valor.greaterThan(MONTO_MAXIMO)) {
      throw new MontoInvalidoError('El monto no puede superar 9,999,999.99');
    }
    return new Dinero(valor);
  }

  /** Crea un importe calculado: redondea a 2 decimales, con la mitad hacia arriba. */
  static redondear(valor: Decimal): Dinero {
    return new Dinero(valor.toDecimalPlaces(DECIMALES, Decimal.ROUND_HALF_UP));
  }

  esCero(): boolean {
    return this.valor.isZero();
  }

  aNumero(): number {
    return this.valor.toNumber();
  }
}

function leerDecimal(entrada: string | number): Decimal {
  try {
    const valor = new Decimal(entrada);
    if (valor.isFinite()) return valor;
  } catch {
    // decimal.js lanza su propio error si el texto no es numérico.
  }
  throw new MontoInvalidoError('El monto debe ser un número válido');
}
