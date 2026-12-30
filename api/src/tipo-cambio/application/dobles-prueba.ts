import Decimal from 'decimal.js';
import { TipoCambio } from '../domain/tipo-cambio';
import type { TipoCambioRepository } from '../domain/tipo-cambio.repository';

/** Repositorio en memoria. Solo lo importan las pruebas. */
export class TiposCambioEnMemoria implements TipoCambioRepository {
  readonly guardados: TipoCambio[] = [];
  lecturas = 0;

  async guardar(tipoCambio: TipoCambio): Promise<void> {
    this.guardados.push(tipoCambio);
  }

  async obtenerUltimo(): Promise<TipoCambio | null> {
    this.lecturas += 1;
    return this.guardados.at(-1) ?? null;
  }
}

export function crearTipoCambio(
  compra = '3.733',
  venta = '3.739',
  obtenidoEn = new Date('2026-12-30T15:00:00Z'),
): TipoCambio {
  return TipoCambio.crear({
    compra: new Decimal(compra),
    venta: new Decimal(venta),
    origen: 'SUNAT',
    fecha: '2026-12-30',
    obtenidoEn,
  });
}
