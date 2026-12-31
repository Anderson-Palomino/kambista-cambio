<script setup lang="ts">
defineProps<{ mensaje: string; reintentable?: boolean }>();
defineEmits<{ reintentar: [] }>();
</script>

<template>
  <div role="alert" class="rounded-md border-2 border-error p-4 text-error">
    <p class="font-medium">{{ mensaje }}</p>
    <button
      v-if="reintentable"
      type="button"
      class="mt-2 min-h-11 rounded-sm font-semibold underline underline-offset-4"
      @click="$emit('reintentar')"
    >
      Intentar otra vez
    </button>
    <slot />
  </div>
</template>
