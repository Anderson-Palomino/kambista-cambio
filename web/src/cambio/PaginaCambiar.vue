<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from 'vue';
import { onBeforeRouteLeave, RouterLink } from 'vue-router';
import { useSesionStore } from '@/auth/sesion.store';
import AvisoError from '@/shared/componentes/AvisoError.vue';
import BotonPrincipal from '@/shared/componentes/BotonPrincipal.vue';
import { formatearMonto } from '@/shared/dinero';
import { enfocarPrimerError } from '@/shared/enfocar-error';
import { formatearDia } from '@/shared/fechas';
import { useTextoPausado } from '@/shared/useTextoPausado';
import CotizadorPartido from './componentes/CotizadorPartido.vue';
import OperacionLista from './componentes/OperacionLista.vue';
import { useTipoCambioStore } from './tipo-cambio.store';
import { useCotizador } from './useCotizador';

const tipoCambio = useTipoCambioStore();
onMounted(tipoCambio.iniciar);
onUnmounted(tipoCambio.detener);

const {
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
} = useCotizador();

// Salir a mitad del envío perdería el resultado, y la persona podría repetir la operación.
// Si la sesión terminó, sí se puede salir.
const sesion = useSesionStore();
const quisoSalir = ref(false);
onBeforeRouteLeave(() => {
  if (!enviando.value || !sesion.autenticado) return true;
  quisoSalir.value = true;
  return false;
});

const formulario = useTemplateRef<HTMLFormElement>('formulario');

const valorDolar = computed(() => {
  const { tipo } = tipoCambio;
  return tipo ? (origen.value === 'USD' ? tipo.compra : tipo.venta).toFixed(3) : '';
});

const textoBoton = computed(() => {
  if (enviando.value) return 'Registrando…';
  return listo.value && cotizacion.value
    ? `Cambiar ${formatearMonto(cotizacion.value.monto, origen.value)}`
    : 'Cambiar';
});

const anuncio = useTextoPausado(() =>
  recibe.value ? `Recibes ${formatearMonto(recibe.value, destino.value)}` : '',
);

async function enviar() {
  quisoSalir.value = false;
  await confirmar();
  if (errorMonto.value || errorMonedas.value) await enfocarPrimerError(formulario.value);
}
</script>

<template>
  <div class="mx-auto w-full max-w-2xl px-4 pt-6 pb-12 sm:px-6 sm:pt-10">
    <OperacionLista
      v-if="operacion"
      :operacion="operacion"
      :tipo-vario="tipoVario"
      @otra="otraOperacion"
    />
    <template v-else>
      <h1 class="mb-6 text-4xl font-extrabold sm:text-5xl">¿Cuánto quieres cambiar?</h1>
      <form ref="formulario" novalidate @submit.prevent="enviar">
        <fieldset :disabled="enviando" class="min-w-0">
          <CotizadorPartido
            v-model:monto="textoMonto"
            v-model:origen="origen"
            v-model:destino="destino"
            class="-mx-4 overflow-hidden sm:mx-0 sm:rounded-xl"
            :recibe="recibe"
            :error-monto="errorMonto"
            :error-monedas="errorMonedas"
            @invertir="invertir"
            @salir-del-monto="salirDelMonto"
          />
        </fieldset>
        <p class="sr-only" aria-live="polite">{{ anuncio }}</p>

        <div class="mt-5 mb-6">
          <AvisoError
            v-if="tipoCambio.estado === 'error'"
            :mensaje="tipoCambio.mensajeError"
            reintentable
            @reintentar="tipoCambio.cargar"
          />
          <p v-else-if="!tipoCambio.tipo" class="text-lg text-tinta-suave" role="status">
            Consultando el tipo de cambio…
          </p>
          <template v-else>
            <p class="text-lg font-semibold">1 dólar = S/ {{ valorDolar }}</p>
            <p class="text-tinta-suave">
              Tipo de cambio de SUNAT del {{ formatearDia(tipoCambio.tipo.fecha) }}
            </p>
          </template>
        </div>

        <AvisoError v-if="errorEnvio" :mensaje="errorEnvio" class="mb-5">
          <RouterLink
            v-if="resultadoIncierto"
            :to="{ name: 'historial' }"
            class="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
            >Ver historial</RouterLink
          >
        </AvisoError>
        <p v-if="enviando && quisoSalir" role="status" class="mb-4 font-medium">
          Espera un momento: estamos registrando tu operación
        </p>
        <BotonPrincipal :cargando="enviando" :disabled="!tipoCambio.tipo">
          {{ textoBoton }}
        </BotonPrincipal>
      </form>
    </template>
  </div>
</template>
