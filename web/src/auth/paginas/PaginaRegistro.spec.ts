import type { VueWrapper } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import { asentar, boton, campo, JUAN, montarApp, simularApi } from '@/pruebas/montar-app';

describe('registro', () => {
  beforeEach(() => sessionStorage.clear());

  const llenar = async (app: VueWrapper, password = 'contraseña123') => {
    await campo(app, 'Nombre').setValue('Juan Pérez');
    await campo(app, 'Email').setValue(JUAN.email);
    await campo(app, 'Contraseña').setValue(password);
  };
  const enviar = async (app: VueWrapper) => {
    await app.get('form').trigger('submit');
    await asentar();
  };

  it('señala los campos vacíos, enfoca el primero y no llama a la API', async () => {
    const api = simularApi({});
    const { app } = await montarApp('/registro');
    await enviar(app);
    expect(app.text()).toContain('Ingresa tu nombre');
    expect(app.text()).toContain('Ingresa tu email');
    expect(app.text()).toContain('Crea una contraseña');
    expect(document.activeElement).toBe(campo(app, 'Nombre').element);
    expect(api.llamadas).toHaveLength(0);
  });

  it.each([
    ['1234567', 'Usa al menos 8 caracteres'],
    ['ñ'.repeat(37), 'La contraseña es demasiado larga'],
  ])('rechaza la contraseña %s', async (password, mensaje) => {
    const api = simularApi({});
    const { app } = await montarApp('/registro');
    await llenar(app, password);
    await enviar(app);
    expect(app.text()).toContain(mensaje);
    expect(api.llamadas).toHaveLength(0);
  });

  it('muestra junto al email que la cuenta ya existe', async () => {
    simularApi({
      'POST /auth/register': () => [
        409,
        { codigo: 'EMAIL_YA_REGISTRADO', mensaje: 'Ya existe una cuenta con ese email' },
      ],
    });
    const { app } = await montarApp('/registro');
    await llenar(app);
    await enviar(app);
    const email = campo(app, 'Email');
    expect(app.get(`[id="${email.attributes('aria-describedby')}"]`).text()).toBe(
      'Ya existe una cuenta con ese email',
    );
    expect(document.activeElement).toBe(email.element);
  });

  it('bloquea el botón mientras envía y luego lleva al ingreso con el email escrito', async () => {
    let responder = () => {};
    const api = simularApi({
      'POST /auth/register': () =>
        new Promise((resolver) => (responder = () => resolver([201, JUAN]))),
    });
    const { app, router } = await montarApp('/registro');
    await llenar(app);
    await enviar(app);
    expect(boton(app, /Crea/).element.disabled).toBe(true);
    await enviar(app);
    responder();
    await asentar();
    expect(api.a('POST /auth/register')).toHaveLength(1);
    expect(router.currentRoute.value.path).toBe('/ingresar');
    expect(app.text()).toContain('Cuenta creada. Ingresa para empezar');
    expect(campo(app, 'Email').element.value).toBe(JUAN.email);
    expect(router.currentRoute.value.fullPath).not.toContain('juan');
  });
});
