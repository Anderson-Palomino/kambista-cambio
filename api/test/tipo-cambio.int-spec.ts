import type { TipoCambioRepository } from '../src/tipo-cambio/domain/tipo-cambio.repository';
import { crearTipoCambio } from '../src/tipo-cambio/application/dobles-prueba';
import { TIPO_CAMBIO_MONGO } from '../src/tipo-cambio/tipo-cambio.tokens';
import { AppPrueba, crearAppPrueba } from './crear-app-prueba';

describe('Tipo de cambio en MongoDB', () => {
  let prueba: AppPrueba;
  let repositorio: TipoCambioRepository;

  beforeAll(async () => {
    prueba = await crearAppPrueba();
    repositorio = prueba.app.get<TipoCambioRepository>(TIPO_CAMBIO_MONGO);
  });

  afterAll(() => prueba.cerrar());

  it('devuelve null si todavía no hay ninguno', async () => {
    expect(await repositorio.obtenerUltimo()).toBeNull();
  });

  it('devuelve el obtenido más recientemente, sin perder decimales', async () => {
    await repositorio.guardar(crearTipoCambio('3.5', '3.506', new Date('2026-12-30T15:01:00Z')));
    await repositorio.guardar(crearTipoCambio('3.4', '3.41', new Date('2026-12-30T15:00:00Z')));
    const ultimo = await repositorio.obtenerUltimo();
    expect(ultimo?.venta.toString()).toBe('3.506');
    expect(ultimo).toEqual(crearTipoCambio('3.5', '3.506', new Date('2026-12-30T15:01:00Z')));
  });
});
