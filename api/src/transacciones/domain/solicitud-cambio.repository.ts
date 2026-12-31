import type { SolicitudCambio } from './solicitud-cambio';

export interface FiltroSolicitudes {
  usuarioId: string;
  desde: Date;
  /** Exclusivo. */
  hasta: Date;
}

export interface Pagina {
  /** Desde 1. */
  numero: number;
  tamano: number;
}

export interface SolicitudCambioRepository {
  siguienteId(): string;
  guardar(solicitud: SolicitudCambio): Promise<void>;
  /** Devuelve las solicitudes de la más reciente a la más antigua. Sin página, todas. */
  buscar(filtro: FiltroSolicitudes, pagina?: Pagina): Promise<SolicitudCambio[]>;
  contar(filtro: FiltroSolicitudes): Promise<number>;
}
