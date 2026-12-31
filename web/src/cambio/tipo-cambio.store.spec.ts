import { flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { simularApi } from '@/pruebas/montar-app';
import { useTipoCambioStore } from './tipo-cambio.store';

const TIPO = { compra: 3.5, venta: 3.506, fecha: '2026-12-31' };

describe('tipo de cambio', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    setActivePinia(createPinia());
  });

  afterEach(() => {
    useTipoCambioStore().detener();
    vi.useRealTimers();
  });

  const cambiarVisibilidad = (estado: 'visible' | 'hidden') => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(estado);
    document.dispatchEvent(new Event('visibilitychange'));
  };

  it('consulta al iniciar y cada 30 segundos, hasta detenerse', async () => {
    const api = simularApi({ 'GET /exchange-rate': () => [200, TIPO] });
    const store = useTipoCambioStore();
    store.iniciar();
    expect(store.estado).toBe('cargando');
    await flushPromises();
    expect(store.estado).toBe('listo');
    expect(store.tipo).toEqual(TIPO);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(api.llamadas).toHaveLength(3);
    store.detener();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(api.llamadas).toHaveLength(3);
  });

  it('se pausa con la pestaña oculta y consulta al volver', async () => {
    const api = simularApi({ 'GET /exchange-rate': () => [200, TIPO] });
    useTipoCambioStore().iniciar();
    await flushPromises();
    cambiarVisibilidad('hidden');
    await vi.advanceTimersByTimeAsync(90_000);
    expect(api.llamadas).toHaveLength(1);
    cambiarVisibilidad('visible');
    await flushPromises();
    expect(api.llamadas).toHaveLength(2);
  });

  it('conserva el tipo más nuevo aunque una consulta anterior responda después', async () => {
    const respuestas: ((compra: number) => void)[] = [];
    simularApi({
      'GET /exchange-rate': () =>
        new Promise((resolver) =>
          respuestas.push((compra) => resolver([200, { ...TIPO, compra }])),
        ),
    });
    const store = useTipoCambioStore();
    const consultas = [store.cargar(), store.cargar()];
    respuestas[1](3.9);
    await consultas[1];
    respuestas[0](3.1);
    await consultas[0];
    expect(store.tipo?.compra).toBe(3.9);
  });

  it('usa el tipo de una consulta lenta si la más nueva falló', async () => {
    let responder: (respuesta: [number, unknown]) => void = () => {};
    let primera = true;
    simularApi({
      'GET /exchange-rate': () => {
        if (!primera) return [503, { codigo: 'X', mensaje: 'Todavía no hay' }];
        primera = false;
        return new Promise((resolver) => (responder = resolver));
      },
    });
    const store = useTipoCambioStore();
    const lenta = store.cargar();
    await store.cargar();
    expect(store.estado).toBe('error');
    responder([200, TIPO]);
    await lenta;
    expect(store.estado).toBe('listo');
    expect(store.tipo).toEqual(TIPO);
  });

  it('muestra un error si nunca hubo tipo, pero conserva el último si ya lo había', async () => {
    let disponible = false;
    simularApi({
      'GET /exchange-rate': () =>
        disponible ? [200, TIPO] : [503, { codigo: 'X', mensaje: 'Todavía no hay' }],
    });
    const store = useTipoCambioStore();
    await store.cargar();
    expect(store.estado).toBe('error');
    expect(store.mensajeError).toBe('Todavía no hay');
    disponible = true;
    await store.cargar();
    disponible = false;
    await store.cargar();
    expect(store.estado).toBe('listo');
    expect(store.tipo).toEqual(TIPO);
  });
});
