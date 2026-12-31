import { ref } from 'vue';
import type { Operacion } from '@/cambio/cambio.api';
import { mensajeDe } from '@/shared/api/error-api';
import { hoyEnLima, restarDias } from '@/shared/fechas';
import { consultarHistorial } from './historial.api';

const DIAS_INICIALES = 30;

export function useHistorial() {
  const hasta = ref(hoyEnLima());
  // El rango incluye ambos extremos.
  const desde = ref(restarDias(hasta.value, DIAS_INICIALES - 1));
  const errorFechas = ref('');
  const operaciones = ref<Operacion[]>([]);
  const estado = ref<'cargando' | 'listo' | 'error'>('cargando');
  const mensajeError = ref('');
  let ultimaBusqueda = 0;

  function validarFechas(): string {
    if (!desde.value || !hasta.value) return 'Elige ambas fechas';
    // YYYY-MM-DD se ordena igual como texto que como fecha.
    return desde.value > hasta.value ? 'La fecha inicial no puede ser posterior a la final' : '';
  }

  async function buscar(): Promise<void> {
    errorFechas.value = validarFechas();
    if (errorFechas.value) return;

    // Las respuestas pueden llegar en desorden: solo cuenta la última búsqueda.
    const busqueda = ++ultimaBusqueda;
    estado.value = 'cargando';
    try {
      const encontradas = await consultarHistorial(desde.value, hasta.value);
      if (busqueda !== ultimaBusqueda) return;
      operaciones.value = encontradas;
      estado.value = 'listo';
    } catch (error) {
      if (busqueda !== ultimaBusqueda) return;
      mensajeError.value = mensajeDe(error);
      estado.value = 'error';
    }
  }

  return { desde, hasta, errorFechas, operaciones, estado, mensajeError, buscar };
}
