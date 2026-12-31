import { computed, ref } from 'vue';
import type { Operacion } from '@/cambio/cambio.api';
import { mensajeDe } from '@/shared/api/error-api';
import { hoyEnLima, restarDias } from '@/shared/fechas';
import { consultarHistorial, POR_PAGINA } from './historial.api';

const DIAS_INICIALES = 30;

export function useHistorial() {
  const hasta = ref(hoyEnLima());
  // El rango incluye ambos extremos.
  const desde = ref(restarDias(hasta.value, DIAS_INICIALES - 1));
  const errorFechas = ref('');
  const operaciones = ref<Operacion[]>([]);
  const total = ref(0);
  const estado = ref<'cargando' | 'listo' | 'error'>('cargando');
  const mensajeError = ref('');
  const cargandoMas = ref(false);
  const errorMas = ref('');
  const pagina = ref(1);
  const hayMas = computed(() => pagina.value * POR_PAGINA < total.value);
  /** El rango de la lista visible, que puede diferir de lo escrito en el filtro. */
  let rango = { desde: '', hasta: '' };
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
    cargandoMas.value = false;
    errorMas.value = '';
    rango = { desde: desde.value, hasta: hasta.value };
    try {
      const encontradas = await consultarHistorial(rango.desde, rango.hasta, 1);
      if (busqueda !== ultimaBusqueda) return;
      operaciones.value = encontradas.datos;
      total.value = encontradas.total;
      pagina.value = 1;
      estado.value = 'listo';
    } catch (error) {
      if (busqueda !== ultimaBusqueda) return;
      mensajeError.value = mensajeDe(error);
      estado.value = 'error';
    }
  }

  async function verMas(): Promise<void> {
    if (cargandoMas.value || !hayMas.value) return;
    const busqueda = ultimaBusqueda;
    cargandoMas.value = true;
    errorMas.value = '';
    try {
      const siguiente = await consultarHistorial(rango.desde, rango.hasta, pagina.value + 1);
      if (busqueda !== ultimaBusqueda) return;
      // Una operación registrada entre página y página corre las demás un lugar.
      const vistas = new Set(operaciones.value.map(({ id }) => id));
      operaciones.value.push(...siguiente.datos.filter(({ id }) => !vistas.has(id)));
      total.value = siguiente.total;
      pagina.value++;
    } catch (error) {
      if (busqueda === ultimaBusqueda) errorMas.value = mensajeDe(error);
    } finally {
      if (busqueda === ultimaBusqueda) cargandoMas.value = false;
    }
  }

  return {
    desde,
    hasta,
    errorFechas,
    operaciones,
    total,
    estado,
    mensajeError,
    buscar,
    hayMas,
    cargandoMas,
    errorMas,
    verMas,
  };
}
