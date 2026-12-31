import { UsuarioNoEncontradoError } from '../../auth/domain/errores';
import type { Rol } from '../../auth/domain/usuario';
import type { UsuarioRepository } from '../../auth/domain/usuario.repository';
import { RangoFechas } from '../domain/rango-fechas';
import type { Pagina, SolicitudCambioRepository } from '../domain/solicitud-cambio.repository';
import { aRespuesta, type SolicitudRespuesta } from './solicitud-respuesta';

export interface PedidoHistorial {
  solicitante: { id: string; rol: Rol };
  userId?: string;
  startDate: string;
  endDate: string;
  pagina?: Pagina;
}

export interface Historial {
  solicitudes: SolicitudRespuesta[];
  /** Cuántas hay en el rango, sin importar la página. */
  total: number;
}

export class ConsultarHistorial {
  constructor(
    private readonly solicitudes: SolicitudCambioRepository,
    private readonly usuarios: UsuarioRepository,
  ) {}

  async ejecutar(pedido: PedidoHistorial): Promise<Historial> {
    const { desde, hasta } = RangoFechas.crear(pedido.startDate, pedido.endDate);
    const usuarioId = await this.resolverUsuario(pedido);
    const filtro = { usuarioId, desde, hasta };
    const [solicitudes, total] = await Promise.all([
      this.solicitudes.buscar(filtro, pedido.pagina),
      this.solicitudes.contar(filtro),
    ]);
    return { solicitudes: solicitudes.map(aRespuesta), total };
  }

  /** Solo un admin puede elegir de quién es el historial. */
  private async resolverUsuario({ solicitante, userId }: PedidoHistorial): Promise<string> {
    if (solicitante.rol !== 'admin' || !userId) return solicitante.id;
    const usuario = await this.usuarios.buscarPorId(userId);
    if (!usuario) throw new UsuarioNoEncontradoError();
    return usuario.id;
  }
}
