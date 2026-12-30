import type { Moneda } from '../../shared/domain/moneda';
import type { SolicitudCambio } from '../domain/solicitud-cambio';

/** Formato del enunciado para crear y listar solicitudes. */
export interface SolicitudRespuesta {
  id: string;
  monedaOrigen: Moneda;
  monedaDestino: Moneda;
  monto: number;
  montoCambiado: number;
  tipoCambio: number;
  fecha: string;
}

export function aRespuesta(solicitud: SolicitudCambio): SolicitudRespuesta {
  return {
    id: solicitud.id,
    monedaOrigen: solicitud.monedaOrigen,
    monedaDestino: solicitud.monedaDestino,
    monto: solicitud.monto.aNumero(),
    montoCambiado: solicitud.montoCambiado.aNumero(),
    tipoCambio: solicitud.tipoCambio.toNumber(),
    fecha: solicitud.fecha.toISOString(),
  };
}
