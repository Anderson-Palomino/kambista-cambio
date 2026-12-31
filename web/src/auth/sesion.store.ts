import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { type DatosRegistro, iniciarSesion, registrarUsuario, type Usuario } from './auth.api';

const CLAVE = 'vuelto.sesion';

interface SesionGuardada {
  token: string;
  usuario: Usuario;
}

export const useSesionStore = defineStore('sesion', () => {
  const sesion = ref<SesionGuardada | null>(leerGuardada());
  /** Mensaje para la pantalla de ingreso, como una cuenta recién creada o una sesión vencida. */
  const aviso = ref('');
  const emailRegistrado = ref('');

  const token = computed(() => sesion.value?.token ?? null);
  const usuario = computed(() => sesion.value?.usuario ?? null);
  const autenticado = computed(() => sesion.value !== null);

  async function entrar(email: string, password: string): Promise<void> {
    const respuesta = await iniciarSesion(email, password);
    sesion.value = { token: respuesta.access_token, usuario: respuesta.usuario };
    // sessionStorage: resiste una recarga y se borra al cerrar la pestaña.
    sessionStorage.setItem(CLAVE, JSON.stringify(sesion.value));
    aviso.value = '';
    emailRegistrado.value = '';
  }

  async function registrar(datos: DatosRegistro): Promise<void> {
    const creado = await registrarUsuario(datos);
    emailRegistrado.value = creado.email;
    aviso.value = 'Cuenta creada. Ingresa para empezar';
  }

  function salir(): void {
    sesion.value = null;
    aviso.value = '';
    sessionStorage.removeItem(CLAVE);
  }

  function vencer(): void {
    salir();
    aviso.value = 'Tu sesión venció. Ingresa otra vez';
  }

  return {
    token,
    usuario,
    autenticado,
    aviso,
    emailRegistrado,
    entrar,
    registrar,
    salir,
    vencer,
  };
});

function leerGuardada(): SesionGuardada | null {
  try {
    const datos = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null');
    return typeof datos?.token === 'string' && typeof datos?.usuario?.id === 'string'
      ? datos
      : null;
  } catch {
    return null;
  }
}
