import type { Reloj } from '../../shared/application/reloj';
import type { Moneda } from '../../shared/domain/moneda';
import { TipoCambioNoDisponibleError } from '../../tipo-cambio/domain/errores';
import type { TipoCambioRepository } from '../../tipo-cambio/domain/tipo-cambio.repository';
import { SolicitudCambio } from '../domain/solicitud-cambio';
import type { SolicitudCambioRepository } from '../domain/solicitud-cambio.repository';
import { aRespuesta, type SolicitudRespuesta } from './solicitud-respuesta';

export interface PedidoCambio {
  usuarioId: string;
  monedaOrigen: Moneda;
  monedaDestino: Moneda;
  monto: number;
}

export class CrearSolicitudCambio {
  constructor(
    private readonly solicitudes: SolicitudCambioRepository,
    private readonly tiposCambio: TipoCambioRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(pedido: PedidoCambio): Promise<SolicitudRespuesta> {
    const tipoCambio = await this.tiposCambio.obtenerUltimo();
    if (!tipoCambio) throw new TipoCambioNoDisponibleError();

    const solicitud = SolicitudCambio.crear({
      ...pedido,
      id: this.solicitudes.siguienteId(),
      tipoCambio,
      fecha: this.reloj.ahora(),
    });
    await this.solicitudes.guardar(solicitud);
    return aRespuesta(solicitud);
  }
}
