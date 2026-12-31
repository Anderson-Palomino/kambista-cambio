<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';
import { RouterLink } from 'vue-router';
import { anchoCifra } from '@/shared/ancho-cifra';
import BotonPrincipal from '@/shared/componentes/BotonPrincipal.vue';
import { formatearMonto } from '@/shared/dinero';
import { formatearFechaHora } from '@/shared/fechas';
import type { Operacion } from '../cambio.api';
import MitadMoneda from './MitadMoneda.vue';

defineProps<{ operacion: Operacion; tipoVario: boolean }>();
defineEmits<{ otra: [] }>();

const titulo = useTemplateRef<HTMLHeadingElement>('titulo');
onMounted(() => titulo.value?.focus());
</script>

<template>
  <section>
    <h1 ref="titulo" tabindex="-1" class="mb-6 text-4xl font-extrabold outline-none sm:text-5xl">
      Cambio registrado
    </h1>
    <div class="-mx-4 overflow-hidden sm:mx-0 sm:rounded-xl">
      <MitadMoneda :moneda="operacion.monedaOrigen" entra-desde="abajo">
        <p class="text-lg font-semibold">Enviaste</p>
        <p
          class="text-4xl font-extrabold sm:text-6xl"
          :style="anchoCifra(formatearMonto(operacion.monto, operacion.monedaOrigen))"
        >
          {{ formatearMonto(operacion.monto, operacion.monedaOrigen) }}
        </p>
      </MitadMoneda>
      <MitadMoneda :moneda="operacion.monedaDestino" entra-desde="arriba">
        <p class="text-lg font-semibold">Recibes</p>
        <p
          class="text-4xl font-extrabold sm:text-6xl"
          :style="anchoCifra(formatearMonto(operacion.montoCambiado, operacion.monedaDestino))"
        >
          {{ formatearMonto(operacion.montoCambiado, operacion.monedaDestino) }}
        </p>
      </MitadMoneda>
    </div>
    <p v-if="tipoVario" role="status" class="mt-5 border-l-4 border-soles pl-3 font-medium">
      El tipo de cambio se actualizó mientras confirmabas. Este es el monto definitivo.
    </p>
    <p class="mt-5 text-lg">
      Tipo de cambio aplicado: S/ {{ operacion.tipoCambio.toFixed(3) }} por dólar
    </p>
    <p class="text-tinta-suave">{{ formatearFechaHora(operacion.fecha) }}</p>
    <div class="mt-8 grid gap-4 sm:grid-cols-2 sm:items-center">
      <BotonPrincipal type="button" @click="$emit('otra')">Hacer otro cambio</BotonPrincipal>
      <RouterLink
        :to="{ name: 'historial' }"
        class="flex min-h-11 items-center justify-center text-lg font-semibold underline underline-offset-4"
        >Ver historial</RouterLink
      >
    </div>
  </section>
</template>
