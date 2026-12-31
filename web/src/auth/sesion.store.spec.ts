import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { guardarSesion, JUAN, simularApi } from '@/pruebas/montar-app';
import { useSesionStore } from './sesion.store';

describe('sesión', () => {
  beforeEach(() => {
    sessionStorage.clear();
    setActivePinia(createPinia());
  });

  it('guarda la sesión al entrar y la recupera después de recargar', async () => {
    simularApi({ 'POST /auth/login': () => [200, { access_token: 'token-1', usuario: JUAN }] });
    await useSesionStore().entrar(JUAN.email, 'contraseña123');
    setActivePinia(createPinia());
    const sesion = useSesionStore();
    expect(sesion.autenticado).toBe(true);
    expect(sesion.usuario).toEqual(JUAN);
    expect(sesion.token).toBe('token-1');
  });

  it('borra todo al salir', () => {
    guardarSesion();
    const sesion = useSesionStore();
    sesion.salir();
    expect(sesion.autenticado).toBe(false);
    expect(sessionStorage.length).toBe(0);
  });

  it.each(['{dañado', 'null', '{"token":5}', '{"token":"x"}'])(
    'trata %s como si no hubiera sesión',
    (guardado) => {
      sessionStorage.setItem('vuelto.sesion', guardado);
      expect(useSesionStore().autenticado).toBe(false);
    },
  );
});
