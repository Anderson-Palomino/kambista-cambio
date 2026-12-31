import type { DatosTipoCambio } from '../domain/tipo-cambio';

/** Puerto hacia la fuente del tipo de cambio. Hoy es SUNAT; cambiarla no afecta al negocio. */
export interface ProveedorTipoCambio {
  consultar(): Promise<DatosTipoCambio>;
}
