import { RelojFijo } from '../../shared/application/dobles-prueba';
import { crearTipoCambio, TiposCambioEnMemoria } from '../../tipo-cambio/application/dobles-prueba';
import { TipoCambioNoDisponibleError } from '../../tipo-cambio/domain/errores';
import { CrearSolicitudCambio } from './crear-solicitud-cambio';
import { SolicitudesEnMemoria } from './dobles-prueba';

const pedido = {
  usuarioId: 'usuario-1',
  monedaOrigen: 'USD',
  monedaDestino: 'PEN',
  monto: 100,
} as const;

describe('CrearSolicitudCambio', () => {
  let solicitudes: SolicitudesEnMemoria;
  let tiposCambio: TiposCambioEnMemoria;
  let crear: CrearSolicitudCambio;

  beforeEach(() => {
    solicitudes = new SolicitudesEnMemoria();
    tiposCambio = new TiposCambioEnMemoria();
    crear = new CrearSolicitudCambio(solicitudes, tiposCambio, new RelojFijo());
  });

  it('guarda la solicitud con el último tipo de cambio y responde como el enunciado', async () => {
    tiposCambio.guardados.push(crearTipoCambio('3.5', '3.506'), crearTipoCambio('3.733', '3.739'));
    expect(await crear.ejecutar(pedido)).toEqual({
      id: 'solicitud-1',
      monedaOrigen: 'USD',
      monedaDestino: 'PEN',
      monto: 100,
      montoCambiado: 373.9,
      tipoCambio: 3.739,
      fecha: '2026-12-30T15:00:00.000Z',
    });
    expect(solicitudes.guardadas[0].usuarioId).toBe('usuario-1');
  });

  it('no opera si no hay un tipo de cambio registrado', async () => {
    await expect(crear.ejecutar(pedido)).rejects.toThrow(TipoCambioNoDisponibleError);
    expect(solicitudes.guardadas).toHaveLength(0);
  });

  it('no guarda una solicitud inválida', async () => {
    tiposCambio.guardados.push(crearTipoCambio());
    await expect(crear.ejecutar({ ...pedido, monto: 0 })).rejects.toThrow();
    expect(solicitudes.guardadas).toHaveLength(0);
  });
});
