import type { SolicitudCambio } from './solicitud-cambio';

export interface FiltroSolicitudes {
  usuarioId: string;
  desde: Date;
  /** Exclusivo. */
  hasta: Date;
}

export interface SolicitudCambioRepository {
  siguienteId(): string;
  guardar(solicitud: SolicitudCambio): Promise<void>;
  /** Devuelve las solicitudes de la más reciente a la más antigua. */
  buscar(filtro: FiltroSolicitudes): Promise<SolicitudCambio[]>;
}
