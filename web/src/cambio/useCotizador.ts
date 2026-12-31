import type Decimal from 'decimal.js';
import { computed, ref } from 'vue';
import { ErrorApi, mensajeDe } from '@/shared/api/error-api';
import { cotizar, formatearCifra, type Moneda, validarMonto } from '@/shared/dinero';
import { crearOperacion, type Operacion } from './cambio.api';
import { useTipoCambioStore } from './tipo-cambio.store';

/** Solo un rechazo de la API asegura que la operación no se registró. */
function fueRechazada(error: unknown): boolean {
  return (
    error instanceof ErrorApi &&
    ((error.estado >= 400 && error.estado < 500) || error.codigo === 'TIPO_CAMBIO_NO_DISPONIBLE')
  );
}

export function useCotizador() {
  const tipoCambio = useTipoCambioStore();

  const textoMonto = ref('');
  const origen = ref<Moneda>('PEN');
  const destino = ref<Moneda>('USD');
  const revisarMonto = ref(false);

  const enviando = ref(false);
  const errorEnvio = ref('');
  const resultadoIncierto = ref(false);
  const operacion = ref<Operacion | null>(null);
  const tipoVario = ref(false);

  const errorMonedas = computed(() =>
    origen.value === destino.value ? 'Elige dos monedas distintas' : '',
  );

  const validacion = computed(() => validarMonto(textoMonto.value, origen.value));

  const cotizacion = computed(() => {
    const resultado = validacion.value;
    if ('error' in resultado || errorMonedas.value || !tipoCambio.tipo) return null;
    return {
      monto: resultado.monto,
      ...cotizar(resultado.monto, origen.value, tipoCambio.tipo),
    };
  });

  const recibe = computed<Decimal | null>(() => cotizacion.value?.recibe ?? null);

  const problemaMonto = computed(() => {
    const resultado = validacion.value;
    if ('error' in resultado) return resultado.error;
    return recibe.value?.isZero() ? 'El monto es muy pequeño: recibirías 0.00' : '';
  });

  /**
   * Se muestra al salir del campo o al enviar, no mientras se escribe por primera vez.
   * La moneda distinta se avisa enseguida: no es un monto a medio escribir.
   */
  const errorMonto = computed(() =>
    revisarMonto.value || 'monedaDistinta' in validacion.value ? problemaMonto.value : '',
  );

  const listo = computed(() => cotizacion.value !== null && !problemaMonto.value);

  function salirDelMonto(): void {
    if (!textoMonto.value.trim()) return;
    revisarMonto.value = true;
    const resultado = validacion.value;
    if ('monto' in resultado) textoMonto.value = formatearCifra(resultado.monto);
  }

  function invertir(): void {
    [origen.value, destino.value] = [destino.value, origen.value];
  }

  async function confirmar(): Promise<void> {
    if (enviando.value) return;
    revisarMonto.value = true;
    errorEnvio.value = '';
    resultadoIncierto.value = false;
    if (!cotizacion.value || !listo.value) return;

    const { monto, tipoAplicado } = cotizacion.value;
    enviando.value = true;
    try {
      const creada = await crearOperacion({
        monedaOrigen: origen.value,
        monedaDestino: destino.value,
        monto: monto.toNumber(),
      });
      operacion.value = creada;
      tipoVario.value = creada.tipoCambio !== tipoAplicado;
    } catch (error) {
      resultadoIncierto.value = !fueRechazada(error);
      errorEnvio.value = resultadoIncierto.value
        ? 'No sabemos si la operación se registró. Revisa tu historial antes de repetirla'
        : mensajeDe(error);
    } finally {
      enviando.value = false;
    }
  }

  function otraOperacion(): void {
    operacion.value = null;
    tipoVario.value = false;
    textoMonto.value = '';
    revisarMonto.value = false;
  }

  return {
    textoMonto,
    origen,
    destino,
    cotizacion,
    recibe,
    errorMonto,
    errorMonedas,
    listo,
    enviando,
    errorEnvio,
    resultadoIncierto,
    operacion,
    tipoVario,
    salirDelMonto,
    invertir,
    confirmar,
    otraOperacion,
  };
}
