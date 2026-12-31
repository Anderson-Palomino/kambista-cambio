import type { Reloj } from '../../shared/application/reloj';
import { TipoCambio } from '../domain/tipo-cambio';
import type { TipoCambioRepository } from '../domain/tipo-cambio.repository';
import type { ProveedorTipoCambio } from './proveedor-tipo-cambio';

export class ActualizarTipoCambio {
  constructor(
    private readonly proveedor: ProveedorTipoCambio,
    private readonly tiposCambio: TipoCambioRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(): Promise<void> {
    const datos = await this.proveedor.consultar();
    await this.tiposCambio.guardar(TipoCambio.crear({ ...datos, obtenidoEn: this.reloj.ahora() }));
  }
}
