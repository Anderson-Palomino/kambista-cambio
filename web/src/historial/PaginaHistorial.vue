<script setup lang="ts">
import { computed, nextTick, onMounted, useTemplateRef } from 'vue';
import { RouterLink } from 'vue-router';
import AvisoError from '@/shared/componentes/AvisoError.vue';
import FilaOperacion from './componentes/FilaOperacion.vue';
import FiltroFechas from './componentes/FiltroFechas.vue';
import { useHistorial } from './useHistorial';

const {
  desde,
  hasta,
  errorFechas,
  operaciones,
  total,
  estado,
  mensajeError,
  buscar,
  hayMas,
  cargandoMas,
  errorMas,
  verMas,
} = useHistorial();
onMounted(buscar);

const lista = useTemplateRef<HTMLUListElement>('lista');
const siguiente = useTemplateRef<HTMLDivElement>('siguiente');

const resumen = computed(() => {
  if (hayMas.value) return `${operaciones.value.length} de ${total.value} operaciones`;
  return operaciones.value.length === 1 ? '1 operación' : `${operaciones.value.length} operaciones`;
});

/** El botón «Ver más» puede desaparecer: el foco pasa a la primera operación nueva o a reintentar. */
async function mostrarMas() {
  const previas = operaciones.value.length;
  await verMas();
  await nextTick();
  const destino = lista.value?.children[previas] ?? siguiente.value?.querySelector('button');
  (destino as HTMLElement | null | undefined)?.focus();
}
</script>

<template>
  <div class="mx-auto w-full max-w-2xl px-4 pt-6 pb-12 sm:px-6 sm:pt-10">
    <h1 class="mb-6 text-4xl font-extrabold sm:text-5xl">Tu historial</h1>
    <FiltroFechas
      v-model:desde="desde"
      v-model:hasta="hasta"
      :error="errorFechas"
      @buscar="buscar"
    />

    <div class="mt-6">
      <p v-if="estado === 'cargando'" role="status" class="py-6 text-lg text-tinta-suave">
        Buscando operaciones…
      </p>
      <AvisoError
        v-else-if="estado === 'error'"
        :mensaje="mensajeError"
        reintentable
        @reintentar="buscar"
      />
      <div v-else-if="operaciones.length === 0" class="py-6">
        <p class="text-lg font-semibold">No hay operaciones entre esas fechas</p>
        <p class="mt-1 text-tinta-suave">Prueba con otro rango o haz un cambio ahora.</p>
        <RouterLink
          :to="{ name: 'cambiar' }"
          class="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
          >Cambiar soles o dólares</RouterLink
        >
      </div>
      <template v-else>
        <p role="status" class="font-medium">
          {{ resumen }}
        </p>
        <ul ref="lista" class="divide-y-2 divide-linea">
          <FilaOperacion
            v-for="operacion in operaciones"
            :key="operacion.id"
            :operacion="operacion"
            tabindex="-1"
          />
        </ul>
        <div ref="siguiente">
          <AvisoError v-if="errorMas" :mensaje="errorMas" reintentable @reintentar="mostrarMas" />
          <button
            v-else-if="hayMas"
            type="button"
            :disabled="cargandoMas"
            class="mt-2 min-h-13 w-full cursor-pointer rounded-md border-2 border-tinta px-6 font-semibold transition-colors hover:bg-tinta hover:text-white disabled:cursor-default disabled:opacity-60"
            @click="mostrarMas"
          >
            {{ cargandoMas ? 'Buscando…' : 'Ver más' }}
          </button>
        </div>
      </template>
    </div>
  </div>
</template>
