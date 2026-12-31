<script setup lang="ts">
import MarcaVuelto from '@/shared/componentes/MarcaVuelto.vue';
import PiePrueba from '@/shared/componentes/PiePrueba.vue';

defineProps<{ titulo: string }>();
</script>

<template>
  <div class="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1">
    <div
      class="grid grid-cols-2 text-2xl font-extrabold [font-stretch:75%] sm:text-4xl lg:grid-cols-1 lg:grid-rows-2 lg:text-7xl xl:text-8xl"
    >
      <p class="flex items-end bg-soles px-4 pt-10 pb-4 sm:px-6 lg:p-12">Tus soles, en dólares.</p>
      <p
        class="flex items-end bg-dolares px-4 pt-10 pb-4 text-white sm:px-6 lg:items-start lg:p-12"
      >
        Y tus dólares, en soles.
      </p>
    </div>
    <div class="flex flex-col">
      <main
        class="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-8 sm:px-6 lg:justify-center"
      >
        <MarcaVuelto />
        <h1 class="mt-8 mb-6 text-4xl font-extrabold">{{ titulo }}</h1>
        <slot />
      </main>
      <PiePrueba />
    </div>
  </div>
</template>
