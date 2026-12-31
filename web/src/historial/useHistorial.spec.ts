import { beforeEach, describe, expect, it, vi } from 'vitest';
import { asentar, simularApi } from '@/pruebas/montar-app';
import { useHistorial } from './useHistorial';

const RUTA = 'GET /transactions/history';

describe('useHistorial', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-31T04:30:00Z') });
    return () => vi.useRealTimers();
  });

  it('empieza con los últimos 30 días en hora de Lima', async () => {
    const api = simularApi({ [RUTA]: () => [200, []] });
    await useHistorial().buscar();
    expect(Object.fromEntries(api.llamadas[0].query)).toEqual({
      startDate: '2026-12-01',
      endDate: '2026-12-30',
      page: '1',
      limit: '20',
    });
  });

  const conPaginas = (total: number) =>
    simularApi({
      [RUTA]: ({ query }) => {
        const inicio = (Number(query.get('page')) - 1) * 20;
        const cuantas = Math.max(0, Math.min(20, total - inicio));
        const datos = Array.from({ length: cuantas }, (_, i) => ({ id: `op-${inicio + i}` }));
        return [200, datos, { 'X-Total-Count': String(total) }];
      },
    });

  it('trae más operaciones hasta completar el total', async () => {
    conPaginas(25);
    const historial = useHistorial();
    await historial.buscar();
    expect(historial.operaciones.value).toHaveLength(20);
    expect(historial.total.value).toBe(25);
    expect(historial.hayMas.value).toBe(true);
    await historial.verMas();
    expect(historial.operaciones.value).toHaveLength(25);
    expect(historial.hayMas.value).toBe(false);
  });

  it('pide más del rango buscado, aunque se editen las fechas sin buscar', async () => {
    const api = conPaginas(25);
    const historial = useHistorial();
    await historial.buscar();
    historial.desde.value = '2020-01-01';
    await historial.verMas();
    expect(api.llamadas[1].query.get('startDate')).toBe('2026-12-01');
  });

  it('no repite una operación si se registró otra entre página y página', async () => {
    simularApi({
      [RUTA]: ({ query }) => [
        200,
        query.get('page') === '1' ? [{ id: 'b' }, { id: 'a' }] : [{ id: 'a' }, { id: 'z' }],
        { 'X-Total-Count': '40' },
      ],
    });
    const historial = useHistorial();
    await historial.buscar();
    await historial.verMas();
    expect(historial.operaciones.value.map((o) => o.id)).toEqual(['b', 'a', 'z']);
  });

  it('si falla al traer más, conserva la lista y permite reintentar la misma página', async () => {
    let falla = false;
    const api = simularApi({
      [RUTA]: ({ query }) =>
        falla ? [500, {}] : [200, [{ id: query.get('page') }], { 'X-Total-Count': '40' }],
    });
    const historial = useHistorial();
    await historial.buscar();
    falla = true;
    await historial.verMas();
    expect(historial.estado.value).toBe('listo');
    expect(historial.errorMas.value).not.toBe('');
    falla = false;
    await historial.verMas();
    expect(historial.errorMas.value).toBe('');
    expect(historial.operaciones.value).toHaveLength(2);
    expect(api.llamadas.map((l) => l.query.get('page'))).toEqual(['1', '2', '2']);
  });

  it('una búsqueda nueva descarta la página que estaba en camino', async () => {
    let soltar = () => {};
    simularApi({
      [RUTA]: ({ query }) =>
        query.get('page') === '2'
          ? new Promise((resolver) => {
              soltar = () => resolver([200, [{ id: 'vieja' }], { 'X-Total-Count': '40' }]);
            })
          : [200, [{ id: 'x' }], { 'X-Total-Count': '40' }],
    });
    const historial = useHistorial();
    await historial.buscar();
    const enCamino = historial.verMas();
    await historial.buscar();
    soltar();
    await enCamino;
    expect(historial.operaciones.value).toEqual([{ id: 'x' }]);
    expect(historial.cargandoMas.value).toBe(false);
  });

  it.each([
    ['', '2026-12-30', 'Elige ambas fechas'],
    ['2026-12-01', '', 'Elige ambas fechas'],
    ['2026-12-30', '2026-12-01', 'La fecha inicial no puede ser posterior a la final'],
  ])('no busca de "%s" a "%s"', async (desde, hasta, mensaje) => {
    const api = simularApi({});
    const historial = useHistorial();
    historial.desde.value = desde;
    historial.hasta.value = hasta;
    await historial.buscar();
    expect(historial.errorFechas.value).toBe(mensaje);
    expect(api.llamadas).toHaveLength(0);
  });

  it('conserva la última búsqueda aunque la anterior responda después', async () => {
    const respuestas: ((id: string) => void)[] = [];
    simularApi({
      [RUTA]: () => new Promise((resolver) => respuestas.push((id) => resolver([200, [{ id }]]))),
    });
    const historial = useHistorial();
    void historial.buscar();
    void historial.buscar();
    await asentar();
    respuestas[1]('nueva');
    await asentar();
    respuestas[0]('antigua');
    await asentar();
    expect(historial.operaciones.value).toEqual([{ id: 'nueva' }]);
    expect(historial.estado.value).toBe('listo');
  });
});
