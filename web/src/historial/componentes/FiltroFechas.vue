<script setup lang="ts">
import { useId, useTemplateRef, watch } from 'vue';
import { enfocarPrimerError } from '@/shared/enfocar-error';

const props = defineProps<{ error: string }>();
defineEmits<{ buscar: [] }>();
const desde = defineModel<string>('desde', { required: true });
const hasta = defineModel<string>('hasta', { required: true });
const id = useId();
const formulario = useTemplateRef<HTMLFormElement>('formulario');

// Quien valida es el composable: aquí solo se lleva el foco al campo cuando informa un error.
watch(
  () => props.error,
  (error) => error && enfocarPrimerError(formulario.value),
);
</script>

<template>
  <form ref="formulario" novalidate @submit.prevent="$emit('buscar')">
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <div>
        <label :for="`${id}-desde`" class="mb-1.5 block font-semibold">Desde</label>
        <input
          :id="`${id}-desde`"
          v-model="desde"
          type="date"
          :aria-invalid="Boolean(error)"
          :aria-describedby="error ? `${id}-error` : undefined"
          class="h-13 w-full min-w-0 rounded-md border-2 bg-white px-3"
          :class="error ? 'border-error' : 'border-tinta/45 hover:border-tinta'"
        />
      </div>
      <div>
        <label :for="`${id}-hasta`" class="mb-1.5 block font-semibold">Hasta</label>
        <input
          :id="`${id}-hasta`"
          v-model="hasta"
          type="date"
          :aria-invalid="Boolean(error)"
          :aria-describedby="error ? `${id}-error` : undefined"
          class="h-13 w-full min-w-0 rounded-md border-2 bg-white px-3"
          :class="error ? 'border-error' : 'border-tinta/45 hover:border-tinta'"
        />
      </div>
      <button
        class="col-span-2 min-h-13 cursor-pointer rounded-md bg-tinta px-6 font-semibold text-white transition-colors hover:bg-dolares sm:col-span-1"
      >
        Ver operaciones
      </button>
    </div>
    <p v-if="error" :id="`${id}-error`" class="mt-2 font-medium text-error">{{ error }}</p>
  </form>
</template>
