import { TipoCambioNoDisponibleError } from '../domain/errores';
import type { TipoCambioRepository } from '../domain/tipo-cambio.repository';

export interface TipoCambioRespuesta {
  compra: number;
  venta: number;
  fecha: string;
}

export class ConsultarTipoCambio {
  constructor(private readonly tiposCambio: TipoCambioRepository) {}

  async ejecutar(): Promise<TipoCambioRespuesta> {
    const tipoCambio = await this.tiposCambio.obtenerUltimo();
    if (!tipoCambio) throw new TipoCambioNoDisponibleError();
    return {
      compra: tipoCambio.compra.toNumber(),
      venta: tipoCambio.venta.toNumber(),
      fecha: tipoCambio.fecha,
    };
  }
}
