import type { SolicitudCambio } from '../domain/solicitud-cambio';
import type {
  FiltroSolicitudes,
  Pagina,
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

  async buscar(filtro: FiltroSolicitudes, pagina?: Pagina): Promise<SolicitudCambio[]> {
    const encontradas = this.filtrar(filtro);
    if (!pagina) return encontradas;
    const inicio = (pagina.numero - 1) * pagina.tamano;
    return encontradas.slice(inicio, inicio + pagina.tamano);
  }

  async contar(filtro: FiltroSolicitudes): Promise<number> {
    return this.filtrar(filtro).length;
  }

  private filtrar({ usuarioId, desde, hasta }: FiltroSolicitudes): SolicitudCambio[] {
    return this.guardadas.filter(
      (s) => s.usuarioId === usuarioId && s.fecha >= desde && s.fecha < hasta,
    );
  }
}
