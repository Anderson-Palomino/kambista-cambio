<script setup lang="ts">
import { computed } from 'vue';
import { anchoCifra } from '@/shared/ancho-cifra';

/** Cada dígito es una columna del 0 al 9 que rueda hasta su valor. */
const props = defineProps<{ texto: string }>();

const caracteres = computed(() =>
  [...props.texto].map((caracter, i, todos) => ({
    caracter,
    esDigito: /\d/.test(caracter),
    // Se cuenta desde la derecha para que los centavos no salten al agregar miles.
    clave: `${todos.length - i}-${/\d/.test(caracter)}`,
  })),
);
</script>

<template>
  <span
    class="inline-flex leading-[1.15] tabular-nums"
    :style="anchoCifra(texto)"
    aria-hidden="true"
  >
    <span
      v-for="{ caracter, esDigito, clave } in caracteres"
      :key="clave"
      class="inline-block h-[1.15em] overflow-hidden"
    >
      <span
        v-if="esDigito"
        class="block transition-transform duration-300 ease-out"
        :style="{ transform: `translateY(-${Number(caracter) * 10}%)` }"
      >
        <span v-for="n in 10" :key="n" class="block h-[1.15em]">{{ n - 1 }}</span>
      </span>
      <template v-else>{{ caracter }}</template>
    </span>
  </span>
</template>
