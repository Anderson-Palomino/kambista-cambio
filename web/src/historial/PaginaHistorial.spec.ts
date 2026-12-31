import { beforeEach, describe, expect, it } from 'vitest';
import {
  asentar,
  boton,
  campo,
  guardarSesion,
  JUAN,
  montarApp,
  simularApi,
} from '@/pruebas/montar-app';

const RUTA = 'GET /transactions/history';
const OPERACION = {
  id: 'op-1',
  monedaOrigen: 'PEN',
  monedaDestino: 'USD',
  monto: 1000,
  montoCambiado: 285.23,
  tipoCambio: 3.506,
  fecha: '2026-12-31T04:30:00.000Z',
};

describe('historial', () => {
  beforeEach(() => {
    sessionStorage.clear();
    guardarSesion();
  });

  it('muestra las operaciones con sus montos y la hora de Lima', async () => {
    simularApi({ [RUTA]: () => [200, [OPERACION]] });
    const { app } = await montarApp('/historial');
    const fila = app.get('main li').text();
    expect(fila).toContain('S/ 1,000.00');
    expect(fila).toContain('US$ 285.23');
    expect(fila).toContain('3.506');
    expect(fila).toMatch(/30 dic/);
  });

  it('informa mientras carga', async () => {
    simularApi({ [RUTA]: () => new Promise(() => {}) });
    const { app } = await montarApp('/historial');
    expect(app.get('[role="status"]').text()).toBe('Buscando operaciones…');
  });

  it('explica que no hay operaciones y ofrece cambiar', async () => {
    simularApi({ [RUTA]: () => [200, []] });
    const { app } = await montarApp('/historial');
    expect(app.text()).toContain('No hay operaciones entre esas fechas');
    expect(app.get('main a').attributes('href')).toBe('/cambiar');
  });

  it('permite reintentar después de un error', async () => {
    let falla = true;
    simularApi({ [RUTA]: () => (falla ? [500, {}] : [200, [OPERACION]]) });
    const { app } = await montarApp('/historial');
    expect(app.find('[role="alert"]').exists()).toBe(true);
    falla = false;
    await boton(app, 'Intentar otra vez').trigger('click');
    await asentar();
    expect(app.findAll('main li')).toHaveLength(1);
  });

  it('filtra por las fechas elegidas', async () => {
    const api = simularApi({ [RUTA]: () => [200, []] });
    const { app } = await montarApp('/historial');
    await campo(app, 'Desde').setValue('2026-11-01');
    await campo(app, 'Hasta').setValue('2026-11-30');
    await app.get('form').trigger('submit');
    await asentar();
    expect(api.llamadas[1].query.toString()).toBe(
      'startDate=2026-11-01&endDate=2026-11-30&page=1&limit=20',
    );
  });

  it('muestra cuántas faltan y lleva el foco a la primera nueva al ver más', async () => {
    simularApi({
      [RUTA]: ({ query }) => [
        200,
        Array.from({ length: query.get('page') === '1' ? 20 : 1 }, (_, i) => ({
          ...OPERACION,
          id: `op-${query.get('page')}-${i}`,
        })),
        { 'X-Total-Count': '21' },
      ],
    });
    const { app } = await montarApp('/historial');
    expect(app.text()).toContain('20 de 21 operaciones');
    await boton(app, 'Ver más').trigger('click');
    await asentar();
    expect(app.text()).toContain('21 operaciones');
    expect(app.findAll('button').some((b) => b.text() === 'Ver más')).toBe(false);
    expect(document.activeElement).toBe(app.findAll('main li')[20].element);
  });

  it('si falla al ver más, lleva el foco al botón para reintentar', async () => {
    simularApi({
      [RUTA]: ({ query }) =>
        query.get('page') === '1' ? [200, [OPERACION], { 'X-Total-Count': '21' }] : [500, {}],
    });
    const { app } = await montarApp('/historial');
    await boton(app, 'Ver más').trigger('click');
    await asentar();
    expect(document.activeElement).toBe(boton(app, 'Intentar otra vez').element);
  });

  it('señala un rango invertido junto a las fechas', async () => {
    const api = simularApi({ [RUTA]: () => [200, []] });
    const { app } = await montarApp('/historial');
    await campo(app, 'Desde').setValue('2026-12-30');
    await campo(app, 'Hasta').setValue('2026-12-01');
    await app.get('form').trigger('submit');
    await asentar();
    expect(app.text()).toContain('La fecha inicial no puede ser posterior a la final');
    expect(document.activeElement).toBe(campo(app, 'Desde').element);
    expect(api.llamadas).toHaveLength(1);
  });

  it('si la sesión vence, avisa y vuelve a la misma página después de ingresar', async () => {
    let vencida = true;
    simularApi({
      [RUTA]: () => (vencida ? [401, { codigo: 'TOKEN_INVALIDO', mensaje: 'Venció' }] : [200, []]),
      'POST /auth/login': () => [200, { access_token: 'token-2', usuario: JUAN }],
    });
    const { app, router } = await montarApp('/historial');
    expect(router.currentRoute.value.path).toBe('/ingresar');
    expect(app.text()).toContain('Tu sesión venció. Ingresa otra vez');

    vencida = false;
    await campo(app, 'Email').setValue(JUAN.email);
    await campo(app, 'Contraseña').setValue('contraseña123');
    await app.get('form').trigger('submit');
    await asentar();
    expect(router.currentRoute.value.path).toBe('/historial');
  });
});
