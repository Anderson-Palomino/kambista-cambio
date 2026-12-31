import { computed, reactive, ref } from 'vue';
import { ErrorApi, mensajeDe } from '@/shared/api/error-api';
import { useCuentaRegresiva } from '@/shared/useCuentaRegresiva';
import { useSesionStore } from './sesion.store';
import { validarEmail } from './validaciones';

export function useFormularioIngreso() {
  const sesion = useSesionStore();
  const espera = useCuentaRegresiva();
  const datos = reactive({ email: sesion.emailRegistrado, password: '' });
  const errores = reactive<{ email?: string; password?: string }>({});
  const errorGeneral = ref('');
  const enviando = ref(false);
  const bloqueado = computed(() => espera.segundos.value > 0);

  function validar(): boolean {
    errores.email = validarEmail(datos.email);
    errores.password = datos.password ? undefined : 'Ingresa tu contraseña';
    return !errores.email && !errores.password;
  }

  /** Devuelve true si la sesión quedó iniciada. */
  async function enviar(): Promise<boolean> {
    if (enviando.value || bloqueado.value) return false;
    errorGeneral.value = '';
    if (!validar()) return false;

    enviando.value = true;
    try {
      await sesion.entrar(datos.email.trim(), datos.password);
      return true;
    } catch (error) {
      if (error instanceof ErrorApi && error.reintentarEnSegundos) {
        espera.iniciar(error.reintentarEnSegundos);
      } else {
        errorGeneral.value = mensajeDe(error);
      }
      return false;
    } finally {
      enviando.value = false;
    }
  }

  return { datos, errores, errorGeneral, enviando, bloqueado, espera: espera.texto, enviar };
}
