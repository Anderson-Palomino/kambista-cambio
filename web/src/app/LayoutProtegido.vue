<script setup lang="ts">
import { RouterLink, RouterView, useRouter } from 'vue-router';
import { useSesionStore } from '@/auth/sesion.store';
import MarcaVuelto from '@/shared/componentes/MarcaVuelto.vue';
import PiePrueba from '@/shared/componentes/PiePrueba.vue';

const sesion = useSesionStore();
const router = useRouter();

function salir() {
  sesion.salir();
  void router.push({ name: 'ingresar' });
}
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <header class="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3 sm:gap-6 sm:px-6">
      <MarcaVuelto class="mr-auto" />
      <nav aria-label="Principal" class="flex gap-1 sm:gap-3">
        <RouterLink
          v-for="enlace in [
            { nombre: 'cambiar', texto: 'Cambiar' },
            { nombre: 'historial', texto: 'Historial' },
          ]"
          :key="enlace.nombre"
          :to="{ name: enlace.nombre }"
          class="flex min-h-11 items-center border-b-3 border-transparent px-2 font-medium hover:border-linea"
          active-class="!border-tinta"
        >
          {{ enlace.texto }}
        </RouterLink>
      </nav>
      <button
        type="button"
        class="min-h-11 cursor-pointer rounded-md px-2 font-medium text-tinta-suave hover:text-tinta sm:px-3"
        @click="salir"
      >
        Salir
      </button>
    </header>
    <main class="flex-1">
      <RouterView />
    </main>
    <PiePrueba />
  </div>
</template>
