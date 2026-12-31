import { RelojFijo } from '../../shared/application/dobles-prueba';
import { crearTipoCambio, TiposCambioEnMemoria } from '../application/dobles-prueba';
import { TipoCambioCacheRepository } from './tipo-cambio-cache.repository';

describe('TipoCambioCacheRepository', () => {
  let mongo: TiposCambioEnMemoria;
  let reloj: RelojFijo;
  let cache: TipoCambioCacheRepository;

  beforeEach(() => {
    mongo = new TiposCambioEnMemoria();
    reloj = new RelojFijo();
    cache = new TipoCambioCacheRepository(mongo, reloj);
  });

  it('consulta la base una sola vez para varias lecturas', async () => {
    mongo.guardados.push(crearTipoCambio());
    await cache.obtenerUltimo();
    expect(await cache.obtenerUltimo()).toBe(mongo.guardados[0]);
    expect(mongo.lecturas).toBe(1);
  });

  it('al guardar persiste y deja listo el valor nuevo', async () => {
    const nuevo = crearTipoCambio('3.8', '3.9');
    await cache.guardar(nuevo);
    expect(mongo.guardados).toEqual([nuevo]);
    expect(await cache.obtenerUltimo()).toBe(nuevo);
    expect(mongo.lecturas).toBe(0);
  });

  it('no actualiza la caché si la base falla al guardar', async () => {
    const anterior = crearTipoCambio();
    await cache.guardar(anterior);
    jest.spyOn(mongo, 'guardar').mockRejectedValueOnce(new Error('sin conexión'));
    await expect(cache.guardar(crearTipoCambio('4', '5'))).rejects.toThrow('sin conexión');
    expect(await cache.obtenerUltimo()).toBe(anterior);
  });

  it('vuelve a leer la base a los 60 segundos', async () => {
    mongo.guardados.push(crearTipoCambio());
    await cache.obtenerUltimo();
    const nuevo = crearTipoCambio('3.8', '3.9');
    mongo.guardados.push(nuevo);
    reloj.avanzarMinutos(1);
    expect(await cache.obtenerUltimo()).toBe(nuevo);
  });

  it('no guarda la ausencia de tipo de cambio', async () => {
    expect(await cache.obtenerUltimo()).toBeNull();
    mongo.guardados.push(crearTipoCambio());
    expect(await cache.obtenerUltimo()).not.toBeNull();
  });
});
