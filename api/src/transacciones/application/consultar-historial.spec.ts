import { UsuariosEnMemoria } from '../../auth/application/dobles-prueba';
import { UsuarioNoEncontradoError } from '../../auth/domain/errores';
import { crearTipoCambio } from '../../tipo-cambio/application/dobles-prueba';
import { SolicitudCambio } from '../domain/solicitud-cambio';
import { ConsultarHistorial } from './consultar-historial';
import { SolicitudesEnMemoria } from './dobles-prueba';

const rango = { startDate: '2026-12-30', endDate: '2026-12-30' };
const user = { id: 'usuario-1', rol: 'user' } as const;
const admin = { id: 'usuario-2', rol: 'admin' } as const;

describe('ConsultarHistorial', () => {
  let consultar: ConsultarHistorial;

  beforeEach(async () => {
    const solicitudes = new SolicitudesEnMemoria();
    const usuarios = new UsuariosEnMemoria();
    for (const { id, rol } of [user, admin]) {
      await usuarios.crear({ nombre: id, email: `${id}@example.com`, passwordHash: 'x', rol });
      await solicitudes.guardar(
        SolicitudCambio.crear({
          id: `de-${id}`,
          usuarioId: id,
          monedaOrigen: 'USD',
          monedaDestino: 'PEN',
          monto: 100,
          tipoCambio: crearTipoCambio(),
          fecha: new Date('2026-12-30T15:00:00Z'),
        }),
      );
    }
    consultar = new ConsultarHistorial(solicitudes, usuarios);
  });

  const idsDe = async (pedido: Parameters<ConsultarHistorial['ejecutar']>[0]) =>
    (await consultar.ejecutar(pedido)).solicitudes.map((s) => s.id);

  it('un user ve solo lo suyo aunque pida el historial de otro', async () => {
    expect(await idsDe({ solicitante: user, userId: admin.id, ...rango })).toEqual([
      'de-usuario-1',
    ]);
  });

  it('un admin ve el historial del usuario que indica', async () => {
    expect(await idsDe({ solicitante: admin, userId: user.id, ...rango })).toEqual([
      'de-usuario-1',
    ]);
  });

  it('un admin ve el suyo si no indica otro usuario', async () => {
    expect(await idsDe({ solicitante: admin, ...rango })).toEqual(['de-usuario-2']);
  });

  it('avisa al admin si el usuario no existe', async () => {
    await expect(idsDe({ solicitante: admin, userId: 'nadie', ...rango })).rejects.toThrow(
      UsuarioNoEncontradoError,
    );
  });

  it('entrega la página pedida y el total del rango', async () => {
    const pedido = { solicitante: user, ...rango };
    const primera = await consultar.ejecutar({ ...pedido, pagina: { numero: 1, tamano: 1 } });
    const segunda = await consultar.ejecutar({ ...pedido, pagina: { numero: 2, tamano: 1 } });
    expect([primera.solicitudes.length, primera.total]).toEqual([1, 1]);
    expect([segunda.solicitudes.length, segunda.total]).toEqual([0, 1]);
  });

  it('devuelve una lista vacía si no hay operaciones en el rango', async () => {
    expect(
      await idsDe({ solicitante: user, startDate: '2026-12-01', endDate: '2026-12-29' }),
    ).toEqual([]);
  });
});
