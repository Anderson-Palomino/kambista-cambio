<script setup lang="ts">
import type { Operacion } from '@/cambio/cambio.api';
import { anchoCifra } from '@/shared/ancho-cifra';
import { formatearMonto, type Moneda } from '@/shared/dinero';
import { formatearFechaHora } from '@/shared/fechas';

defineProps<{ operacion: Operacion }>();

const COLOR: Record<Moneda, string> = {
  PEN: 'bg-soles text-tinta',
  USD: 'bg-dolares text-white',
};
</script>

<template>
  <li class="py-4">
    <div class="grid grid-cols-2 overflow-hidden rounded-md text-lg font-bold sm:text-2xl">
      <p class="px-3 py-3 sm:px-5" :class="COLOR[operacion.monedaOrigen]">
        <span class="block text-sm font-medium sm:text-base">Enviaste</span>
        <span :style="anchoCifra(formatearMonto(operacion.monto, operacion.monedaOrigen))">{{
          formatearMonto(operacion.monto, operacion.monedaOrigen)
        }}</span>
      </p>
      <p class="px-3 py-3 sm:px-5" :class="COLOR[operacion.monedaDestino]">
        <span class="block text-sm font-medium sm:text-base">Recibiste</span>
        <span
          :style="anchoCifra(formatearMonto(operacion.montoCambiado, operacion.monedaDestino))"
          >{{ formatearMonto(operacion.montoCambiado, operacion.monedaDestino) }}</span
        >
      </p>
    </div>
    <p class="mt-2 flex flex-wrap justify-between gap-x-4 text-tinta-suave">
      <time :datetime="operacion.fecha">{{ formatearFechaHora(operacion.fecha) }}</time>
      <span>1 dólar = S/ {{ operacion.tipoCambio.toFixed(3) }}</span>
    </p>
  </li>
</template>
