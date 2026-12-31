import { UsuarioNoEncontradoError } from '../../auth/domain/errores';
import type { Rol } from '../../auth/domain/usuario';
import type { UsuarioRepository } from '../../auth/domain/usuario.repository';
import { RangoFechas } from '../domain/rango-fechas';
import type { SolicitudCambioRepository } from '../domain/solicitud-cambio.repository';
import { aRespuesta, type SolicitudRespuesta } from './solicitud-respuesta';

export interface PedidoHistorial {
  solicitante: { id: string; rol: Rol };
  userId?: string;
  startDate: string;
  endDate: string;
}

export class ConsultarHistorial {
  constructor(
    private readonly solicitudes: SolicitudCambioRepository,
    private readonly usuarios: UsuarioRepository,
  ) {}

  async ejecutar(pedido: PedidoHistorial): Promise<SolicitudRespuesta[]> {
    const { desde, hasta } = RangoFechas.crear(pedido.startDate, pedido.endDate);
    const usuarioId = await this.resolverUsuario(pedido);
    const solicitudes = await this.solicitudes.buscar({ usuarioId, desde, hasta });
    return solicitudes.map(aRespuesta);
  }

  /** Solo un admin puede elegir de quién es el historial. */
  private async resolverUsuario({ solicitante, userId }: PedidoHistorial): Promise<string> {
    if (solicitante.rol !== 'admin' || !userId) return solicitante.id;
    const usuario = await this.usuarios.buscarPorId(userId);
    if (!usuario) throw new UsuarioNoEncontradoError();
    return usuario.id;
  }
}
