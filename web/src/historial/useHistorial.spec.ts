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
    });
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
