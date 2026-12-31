import { beforeEach, describe, expect, it, vi } from 'vitest';
import { asentar, boton, campo, guardarSesion, montarApp, simularApi } from '@/pruebas/montar-app';

const TIPO = { compra: 3.5, venta: 3.506, fecha: '2026-12-31' };

describe('pantalla de cambio', () => {
  beforeEach(() => {
    sessionStorage.clear();
    guardarSesion();
  });

  it('informa que está consultando el tipo de cambio', async () => {
    simularApi({ 'GET /exchange-rate': () => new Promise(() => {}) });
    const { app } = await montarApp('/cambiar');
    expect(app.text()).toContain('Consultando el tipo de cambio');
    expect(boton(app, 'Cambiar').element.disabled).toBe(true);
  });

  it('permite reintentar si no pudo consultarlo', async () => {
    let falla = true;
    simularApi({
      'GET /exchange-rate': () =>
        falla ? [503, { codigo: 'X', mensaje: 'Todavía no hay un tipo de cambio' }] : [200, TIPO],
    });
    const { app } = await montarApp('/cambiar');
    expect(app.get('[role="alert"]').text()).toContain('Todavía no hay un tipo de cambio');
    falla = false;
    await boton(app, 'Intentar otra vez').trigger('click');
    await asentar();
    expect(app.text()).toContain('1 dólar = S/ 3.506');
  });

  it('cotiza, registra la operación y permite hacer otra', async () => {
    const api = simularApi({
      'GET /exchange-rate': () => [200, TIPO],
      'POST /transactions': () => [
        201,
        {
          id: 'op-1',
          monedaOrigen: 'PEN',
          monedaDestino: 'USD',
          monto: 1000,
          montoCambiado: 285.23,
          tipoCambio: 3.506,
          fecha: '2026-12-31T15:00:00.000Z',
        },
      ],
    });
    const { app } = await montarApp('/cambiar');
    await campo(app, 'Envías').setValue('1000');
    await vi.waitFor(() =>
      expect(app.get('[aria-live="polite"]').text()).toBe('Recibes US$ 285.23'),
    );
    await boton(app, 'Cambiar S/ 1,000.00').trigger('submit');
    await asentar();
    expect(api.a('POST /transactions')).toHaveLength(1);
    expect(app.get('h1').text()).toBe('Cambio registrado');
    expect(document.activeElement).toBe(app.get('h1').element);
    expect(app.text()).toContain('US$ 285.23');
    await boton(app, 'Hacer otro cambio').trigger('click');
    expect(campo(app, 'Envías').element.value).toBe('');
  });

  it('invierte las monedas con un botón', async () => {
    simularApi({ 'GET /exchange-rate': () => [200, TIPO] });
    const { app } = await montarApp('/cambiar');
    const monedas = () => app.findAll('select').map((s) => (s.element as HTMLSelectElement).value);
    expect(monedas()).toEqual(['PEN', 'USD']);
    await app.get('button[aria-label="Invertir monedas"]').trigger('click');
    expect(monedas()).toEqual(['USD', 'PEN']);
    expect(app.text()).toContain('1 dólar = S/ 3.500');
  });

  it('muestra el error de monedas iguales y enfoca el campo al intentar enviar', async () => {
    simularApi({ 'GET /exchange-rate': () => [200, TIPO] });
    const { app } = await montarApp('/cambiar');
    await campo(app, 'Envías').setValue('100');
    await app.findAll('select')[1].setValue('PEN');
    expect(app.text()).toContain('Elige dos monedas distintas');
    await app.get('form').trigger('submit');
    await asentar();
    expect((document.activeElement as HTMLElement).getAttribute('aria-invalid')).toBe('true');
  });

  it('deja de consultar el tipo de cambio al ir a otra pantalla', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const api = simularApi({
      'GET /exchange-rate': () => [200, TIPO],
      'GET /transactions/history': () => [200, []],
    });
    const { router } = await montarApp('/cambiar');
    await router.push('/historial');
    await asentar();
    await vi.advanceTimersByTimeAsync(60_000);
    vi.useRealTimers();
    expect(api.a('GET /exchange-rate')).toHaveLength(1);
  });

  it('no deja ir a otra pantalla mientras se registra la operación', async () => {
    simularApi({
      'GET /exchange-rate': () => [200, TIPO],
      'POST /transactions': () => new Promise(() => {}),
    });
    const { app, router } = await montarApp('/cambiar');
    await campo(app, 'Envías').setValue('100');
    await app.get('form').trigger('submit');
    await router.push('/historial');
    await asentar();
    expect(router.currentRoute.value.path).toBe('/cambiar');
    expect(app.text()).toContain('Espera un momento: estamos registrando tu operación');
    expect(document.title).toBe('Cambiar | Vuelto');
  });

  it('si la sesión vence al registrar, lleva al ingreso y recuerda la pantalla', async () => {
    simularApi({
      'GET /exchange-rate': () => [200, TIPO],
      'POST /transactions': () => [401, { codigo: 'NO_AUTENTICADO', mensaje: 'Inicia sesión' }],
    });
    const { app, router } = await montarApp('/cambiar');
    await campo(app, 'Envías').setValue('100');
    await app.get('form').trigger('submit');
    await asentar();
    expect(router.currentRoute.value.fullPath).toBe('/ingresar?volver=/cambiar');
  });
});
