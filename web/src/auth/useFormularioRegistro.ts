import { reactive, ref } from 'vue';
import { ErrorApi, mensajeDe } from '@/shared/api/error-api';
import { useSesionStore } from './sesion.store';
import { validarEmail, validarNombre, validarPasswordNueva } from './validaciones';

export function useFormularioRegistro() {
  const sesion = useSesionStore();
  const datos = reactive({ nombre: '', email: '', password: '' });
  const errores = reactive<{ nombre?: string; email?: string; password?: string }>({});
  const errorGeneral = ref('');
  const enviando = ref(false);

  function validar(): boolean {
    errores.nombre = validarNombre(datos.nombre);
    errores.email = validarEmail(datos.email);
    errores.password = validarPasswordNueva(datos.password);
    return !errores.nombre && !errores.email && !errores.password;
  }

  /** Devuelve true si la cuenta quedó creada. */
  async function enviar(): Promise<boolean> {
    if (enviando.value) return false;
    errorGeneral.value = '';
    if (!validar()) return false;

    enviando.value = true;
    try {
      await sesion.registrar({
        nombre: datos.nombre.trim(),
        email: datos.email.trim(),
        password: datos.password,
      });
      return true;
    } catch (error) {
      if (error instanceof ErrorApi && error.codigo === 'EMAIL_YA_REGISTRADO') {
        errores.email = error.message;
      } else {
        errorGeneral.value = mensajeDe(error);
      }
      return false;
    } finally {
      enviando.value = false;
    }
  }

  return { datos, errores, errorGeneral, enviando, enviar };
}
