import type { Reloj } from '../../shared/application/reloj';
import type { TipoCambio } from '../domain/tipo-cambio';
import type { TipoCambioRepository } from '../domain/tipo-cambio.repository';

const VIGENCIA_MS = 60_000;

/**
 * Envuelve a otro repositorio con el mismo puerto (patrón Decorator): quien lo usa no sabe
 * que hay una caché. Vence para que varias instancias no se queden con un valor antiguo.
 */
export class TipoCambioCacheRepository implements TipoCambioRepository {
  private actual: { tipoCambio: TipoCambio; venceEn: number } | null = null;

  constructor(
    private readonly origen: TipoCambioRepository,
    private readonly reloj: Reloj,
  ) {}

  async guardar(tipoCambio: TipoCambio): Promise<void> {
    await this.origen.guardar(tipoCambio);
    this.recordar(tipoCambio);
  }

  async obtenerUltimo(): Promise<TipoCambio | null> {
    if (this.actual && this.actual.venceEn > this.reloj.ahora().getTime()) {
      return this.actual.tipoCambio;
    }
    const tipoCambio = await this.origen.obtenerUltimo();
    if (tipoCambio) this.recordar(tipoCambio);
    return tipoCambio;
  }

  private recordar(tipoCambio: TipoCambio): void {
    // Una lectura lenta no debe pisar un valor más nuevo que el job acaba de guardar.
    if (this.actual && this.actual.tipoCambio.obtenidoEn > tipoCambio.obtenidoEn) return;
    this.actual = { tipoCambio, venceEn: this.reloj.ahora().getTime() + VIGENCIA_MS };
  }
}
