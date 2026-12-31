<script setup lang="ts">
import { type Moneda, MONEDAS } from '@/shared/dinero';

defineProps<{ etiqueta: string; invalido?: boolean; describe?: string }>();
const moneda = defineModel<Moneda>({ required: true });
</script>

<template>
  <span class="relative inline-flex items-center">
    <select
      v-model="moneda"
      :aria-label="etiqueta"
      :aria-invalid="Boolean(invalido)"
      :aria-describedby="invalido ? describe : undefined"
      class="min-h-11 cursor-pointer appearance-none rounded-md border-2 border-current bg-transparent py-1 pr-9 pl-3 text-lg font-semibold"
    >
      <option
        v-for="(datos, codigo) in MONEDAS"
        :key="codigo"
        :value="codigo"
        class="bg-white text-tinta"
      >
        {{ datos.nombre }}
      </option>
    </select>
    <svg
      class="pointer-events-none absolute right-3 size-3"
      viewBox="0 0 12 8"
      fill="none"
      stroke="currentColor"
      stroke-width="2.5"
      aria-hidden="true"
    >
      <path d="m1 1.5 5 5 5-5" />
    </svg>
  </span>
</template>
