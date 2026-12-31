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

const tipo = () => [200, { compra: 3.5, venta: 3.506, fecha: '2026-12-31' }] as [number, unknown];
const login = () => [200, { access_token: 'token-2', usuario: JUAN }] as [number, unknown];

describe('rutas protegidas', () => {
  beforeEach(() => sessionStorage.clear());

  const ingresar = async (app: Awaited<ReturnType<typeof montarApp>>['app']) => {
    await campo(app, 'Email').setValue(JUAN.email);
    await campo(app, 'Contraseña').setValue('contraseña123');
    await app.get('form').trigger('submit');
    await asentar();
  };

  it('sin sesión lleva al ingreso y recuerda a dónde se iba', async () => {
    const { router } = await montarApp('/historial');
    expect(router.currentRoute.value.fullPath).toBe('/ingresar?volver=/historial');
  });

  it('con sesión no muestra el ingreso ni el registro', async () => {
    guardarSesion();
    simularApi({ 'GET /exchange-rate': tipo });
    expect((await montarApp('/ingresar')).router.currentRoute.value.path).toBe('/cambiar');
    expect((await montarApp('/registro')).router.currentRoute.value.path).toBe('/cambiar');
  });

  it.each(['https://otro.com', '//otro.com', '/\\otro.com'])(
    'ignora un destino externo: %s',
    async (volver) => {
      simularApi({ 'POST /auth/login': login, 'GET /exchange-rate': tipo });
      const { app, router } = await montarApp(`/ingresar?volver=${encodeURIComponent(volver)}`);
      await ingresar(app);
      expect(router.currentRoute.value.fullPath).toBe('/cambiar');
    },
  );

  it.each(['/ingresar', '/registro', '/cambiar', '/historial'])(
    'muestra el pie de la prueba en %s',
    async (ruta) => {
      if (ruta === '/cambiar' || ruta === '/historial') guardarSesion();
      simularApi({ 'GET /exchange-rate': tipo, 'GET /transactions/history': () => [200, []] });
      const { app } = await montarApp(ruta);
      expect(app.get('footer').text()).toBe('Prueba técnica para Kambista');
    },
  );

  it.each(['/cambiar', '/historial'])('permite salir desde %s', async (ruta) => {
    guardarSesion();
    simularApi({ 'GET /exchange-rate': tipo, 'GET /transactions/history': () => [200, []] });
    const { app, router } = await montarApp(ruta);
    await boton(app, 'Salir').trigger('click');
    await asentar();
    expect(router.currentRoute.value.path).toBe('/ingresar');
    expect(sessionStorage.length).toBe(0);
    expect(app.text()).not.toContain('Tu sesión venció');
  });
});
