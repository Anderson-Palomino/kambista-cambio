import type { SolicitudCambio } from '../domain/solicitud-cambio';
import type {
  FiltroSolicitudes,
  SolicitudCambioRepository,
} from '../domain/solicitud-cambio.repository';

/** Repositorio en memoria. Solo lo importan las pruebas. */
export class SolicitudesEnMemoria implements SolicitudCambioRepository {
  readonly guardadas: SolicitudCambio[] = [];

  siguienteId(): string {
    return `solicitud-${this.guardadas.length + 1}`;
  }

  async guardar(solicitud: SolicitudCambio): Promise<void> {
    this.guardadas.push(solicitud);
  }

  async buscar({ usuarioId, desde, hasta }: FiltroSolicitudes): Promise<SolicitudCambio[]> {
    return this.guardadas.filter(
      (s) => s.usuarioId === usuarioId && s.fecha >= desde && s.fecha < hasta,
    );
  }
}
