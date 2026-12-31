<script setup lang="ts">
import { useId } from 'vue';

defineOptions({ inheritAttrs: false });
defineProps<{ etiqueta: string; error?: string; ayuda?: string }>();
const valor = defineModel<string>({ required: true });
const id = useId();
</script>

<template>
  <div>
    <label :for="id" class="mb-1.5 block font-semibold">{{ etiqueta }}</label>
    <input
      :id="id"
      v-model="valor"
      v-bind="$attrs"
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined"
      class="h-13 w-full rounded-md border-2 bg-white px-3.5 text-lg"
      :class="error ? 'border-error' : 'border-tinta/45 hover:border-tinta'"
    />
    <p v-if="error" :id="`${id}-error`" class="mt-1.5 font-medium text-error">{{ error }}</p>
    <p v-else-if="ayuda" :id="`${id}-ayuda`" class="mt-1.5 text-tinta-suave">{{ ayuda }}</p>
  </div>
</template>
