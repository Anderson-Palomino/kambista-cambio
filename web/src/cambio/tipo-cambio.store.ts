import { defineStore } from 'pinia';
import { ref } from 'vue';
import { mensajeDe } from '@/shared/api/error-api';
import { consultarTipoCambio, type TipoCambio } from './cambio.api';

/** El mismo ritmo con que la API consulta a SUNAT. */
const INTERVALO_MS = 30_000;

export const useTipoCambioStore = defineStore('tipo-cambio', () => {
  const tipo = ref<TipoCambio | null>(null);
  const estado = ref<'cargando' | 'listo' | 'error'>('cargando');
  const mensajeError = ref('');
  let temporizador: ReturnType<typeof setInterval> | undefined;

  async function cargar(): Promise<void> {
    if (!tipo.value) estado.value = 'cargando';
    try {
      tipo.value = await consultarTipoCambio();
      estado.value = 'listo';
    } catch (error) {
      // Con un tipo anterior se sigue cotizando: la API fija el definitivo al operar.
      if (tipo.value) return;
      mensajeError.value = mensajeDe(error);
      estado.value = 'error';
    }
  }

  function programar(): void {
    clearInterval(temporizador);
    if (document.visibilityState === 'hidden') return;
    void cargar();
    temporizador = setInterval(() => void cargar(), INTERVALO_MS);
  }

  function iniciar(): void {
    document.addEventListener('visibilitychange', programar);
    programar();
  }

  function detener(): void {
    document.removeEventListener('visibilitychange', programar);
    clearInterval(temporizador);
  }

  return { tipo, estado, mensajeError, cargar, iniciar, detener };
});
