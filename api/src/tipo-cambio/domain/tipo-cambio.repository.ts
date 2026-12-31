import type { TipoCambio } from './tipo-cambio';

export interface TipoCambioRepository {
  guardar(tipoCambio: TipoCambio): Promise<void>;
  obtenerUltimo(): Promise<TipoCambio | null>;
}
