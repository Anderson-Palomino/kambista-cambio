<script setup lang="ts">
import type { Moneda } from '@/shared/dinero';

/** Mitad del cotizador, pintada con el color de su moneda. */
defineProps<{ moneda: Moneda; entraDesde: 'arriba' | 'abajo' }>();
</script>

<template>
  <div
    class="relative isolate overflow-hidden px-4 py-6 transition-colors duration-300 sm:px-8 sm:py-8"
    :class="moneda === 'USD' ? 'text-white' : 'text-tinta'"
  >
    <!-- Al invertir, el color nuevo entra desde la otra mitad: parecen cruzarse. -->
    <Transition :name="`cruce-${entraDesde}`">
      <div
        :key="moneda"
        class="absolute inset-0 -z-10"
        :class="moneda === 'USD' ? 'bg-dolares' : 'bg-soles'"
      />
    </Transition>
    <slot />
  </div>
</template>

<style scoped>
.cruce-arriba-enter-active,
.cruce-abajo-enter-active {
  z-index: -5;
  transition: transform 320ms cubic-bezier(0.3, 0.8, 0.3, 1);
}
.cruce-arriba-leave-active,
.cruce-abajo-leave-active {
  transition: opacity 320ms;
}
.cruce-arriba-enter-from {
  transform: translateY(-100%);
}
.cruce-abajo-enter-from {
  transform: translateY(100%);
}
</style>
