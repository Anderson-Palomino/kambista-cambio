import type { VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { asentar, boton, campo, JUAN, montarApp, simularApi } from '@/pruebas/montar-app';

describe('ingreso', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => vi.useRealTimers());

  const enviar = async (app: VueWrapper) => {
    await campo(app, 'Email').setValue(JUAN.email);
    await campo(app, 'Contraseña').setValue('equivocada');
    await app.get('form').trigger('submit');
    await asentar();
  };

  it('pide los datos que faltan sin llamar a la API', async () => {
    const api = simularApi({});
    const { app } = await montarApp('/ingresar');
    await app.get('form').trigger('submit');
    expect(app.text()).toContain('Ingresa tu email');
    expect(app.text()).toContain('Ingresa tu contraseña');
    expect(api.llamadas).toHaveLength(0);
  });

  it('muestra el mensaje de la API y conserva el email', async () => {
    simularApi({
      'POST /auth/login': () => [
        401,
        {
          codigo: 'CREDENCIALES_INVALIDAS',
          mensaje: 'El email o la contraseña no son correctos',
        },
      ],
    });
    const { app } = await montarApp('/ingresar');
    await enviar(app);
    expect(app.get('[role="alert"]').text()).toContain('El email o la contraseña no son correctos');
    expect(campo(app, 'Email').element.value).toBe(JUAN.email);
  });

  it('muestra una cuenta regresiva y bloquea el botón al superar el límite', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    simularApi({
      'POST /auth/login': () => [
        429,
        { codigo: 'DEMASIADOS_INTENTOS', mensaje: 'Demasiados intentos' },
        { 'Retry-After': '90' },
      ],
    });
    const { app } = await montarApp('/ingresar');
    await enviar(app);
    expect(app.text()).toContain('1:30');
    expect(boton(app, 'Ingresar').element.disabled).toBe(true);
    await campo(app, 'Email').setValue('otro@example.com');
    expect(boton(app, 'Ingresar').element.disabled).toBe(false);
    await campo(app, 'Email').setValue(JUAN.email);
    expect(boton(app, 'Ingresar').element.disabled).toBe(true);
    await vi.advanceTimersByTimeAsync(85_000);
    expect(app.text()).toContain('0:05');
    await vi.advanceTimersByTimeAsync(5_000);
    expect(boton(app, 'Ingresar').element.disabled).toBe(false);
  });
});
