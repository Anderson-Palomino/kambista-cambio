<script setup lang="ts">
defineProps<{ cargando?: boolean; disabled?: boolean }>();
</script>

<template>
  <button
    :disabled="cargando || disabled"
    :aria-busy="cargando"
    class="min-h-14 w-full rounded-md bg-tinta px-6 py-3 text-lg font-semibold text-white transition-colors hover:bg-dolares disabled:cursor-not-allowed disabled:bg-tinta-suave"
  >
    <slot />
  </button>
</template>
