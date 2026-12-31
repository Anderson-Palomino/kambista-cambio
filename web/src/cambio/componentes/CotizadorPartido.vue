<script setup lang="ts">
import type Decimal from 'decimal.js';
import { computed, useId } from 'vue';
import { anchoCifra } from '@/shared/ancho-cifra';
import { formatearCifra, type Moneda, MONEDAS } from '@/shared/dinero';
import CifraAnimada from './CifraAnimada.vue';
import MitadMoneda from './MitadMoneda.vue';
import SelectorMoneda from './SelectorMoneda.vue';

const props = defineProps<{
  recibe: Decimal | null;
  errorMonto: string;
  errorMonedas: string;
}>();
defineEmits<{ invertir: []; salirDelMonto: [] }>();

const monto = defineModel<string>('monto', { required: true });
const origen = defineModel<Moneda>('origen', { required: true });
const destino = defineModel<Moneda>('destino', { required: true });

const id = useId();
const cifraRecibe = computed(() => formatearCifra(props.recibe ?? 0));
</script>

<template>
  <div class="relative">
    <MitadMoneda :moneda="origen" entra-desde="abajo">
      <div class="flex items-center justify-between gap-4">
        <label :for="`${id}-monto`" class="text-lg font-semibold">Envías</label>
        <SelectorMoneda v-model="origen" etiqueta="Moneda que envías" />
      </div>
      <div class="mt-3 flex items-baseline gap-2 text-5xl font-extrabold sm:text-7xl">
        <span class="text-[0.55em] whitespace-nowrap">{{ MONEDAS[origen].simbolo }}</span>
        <input
          :id="`${id}-monto`"
          v-model="monto"
          inputmode="decimal"
          autocomplete="off"
          placeholder="0.00"
          :aria-invalid="Boolean(errorMonto)"
          :aria-describedby="errorMonto ? `${id}-error-monto` : undefined"
          :style="anchoCifra(monto)"
          class="w-full min-w-0 rounded-sm bg-transparent leading-[1.15] tabular-nums placeholder:text-current placeholder:opacity-60"
          @blur="$emit('salirDelMonto')"
        />
      </div>
      <p
        v-if="errorMonto"
        :id="`${id}-error-monto`"
        role="alert"
        class="mt-2 inline-block rounded-sm bg-white px-2 py-1 font-semibold text-error"
      >
        {{ errorMonto }}
      </p>
    </MitadMoneda>

    <div class="relative z-10 h-0">
      <button
        type="button"
        aria-label="Invertir monedas"
        class="group absolute left-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-4 border-white bg-tinta text-white"
        @click="$emit('invertir')"
      >
        <svg
          class="size-6 transition-transform duration-300 group-active:rotate-180"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M8 4v16m0 0-4-4m4 4 4-4M16 20V4m0 0-4 4m4-4 4 4" />
        </svg>
      </button>
    </div>

    <MitadMoneda :moneda="destino" entra-desde="arriba">
      <div class="flex items-center justify-between gap-4">
        <span class="text-lg font-semibold">Recibes</span>
        <SelectorMoneda
          v-model="destino"
          etiqueta="Moneda que recibes"
          :invalido="Boolean(errorMonedas)"
          :describe="`${id}-error-monedas`"
        />
      </div>
      <div class="mt-3 flex items-baseline gap-2 text-5xl font-extrabold sm:text-7xl">
        <span class="text-[0.55em] whitespace-nowrap" aria-hidden="true">{{
          MONEDAS[destino].simbolo
        }}</span>
        <CifraAnimada :texto="cifraRecibe" :class="{ 'opacity-60': !recibe }" />
      </div>
      <p
        v-if="errorMonedas"
        :id="`${id}-error-monedas`"
        role="alert"
        class="mt-2 inline-block rounded-sm bg-white px-2 py-1 font-semibold text-error"
      >
        {{ errorMonedas }}
      </p>
    </MitadMoneda>
  </div>
</template>
