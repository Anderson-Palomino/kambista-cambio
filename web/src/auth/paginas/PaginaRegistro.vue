<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import AvisoError from '@/shared/componentes/AvisoError.vue';
import BotonPrincipal from '@/shared/componentes/BotonPrincipal.vue';
import CampoTexto from '@/shared/componentes/CampoTexto.vue';
import { enfocarPrimerError } from '@/shared/enfocar-error';
import MarcoAcceso from '../componentes/MarcoAcceso.vue';
import { useFormularioRegistro } from '../useFormularioRegistro';

const router = useRouter();
const ruta = useRoute();
const formulario = useTemplateRef<HTMLFormElement>('formulario');
const { datos, errores, errorGeneral, enviando, enviar } = useFormularioRegistro();

async function crear() {
  if (await enviar()) await router.push({ name: 'ingresar', query: ruta.query });
  else await enfocarPrimerError(formulario.value);
}
</script>

<template>
  <MarcoAcceso titulo="Crea tu cuenta">
    <form ref="formulario" class="grid gap-5" novalidate @submit.prevent="crear">
      <CampoTexto
        v-model="datos.nombre"
        etiqueta="Nombre"
        autocomplete="name"
        :error="errores.nombre"
      />
      <CampoTexto
        v-model="datos.email"
        etiqueta="Email"
        type="email"
        autocomplete="email"
        :error="errores.email"
      />
      <CampoTexto
        v-model="datos.password"
        etiqueta="Contraseña"
        type="password"
        autocomplete="new-password"
        ayuda="Al menos 8 caracteres"
        :error="errores.password"
      />
      <AvisoError v-if="errorGeneral" :mensaje="errorGeneral" />
      <BotonPrincipal :cargando="enviando">
        {{ enviando ? 'Creando cuenta…' : 'Crear cuenta' }}
      </BotonPrincipal>
    </form>
    <p class="mt-6">
      ¿Ya tienes cuenta?
      <RouterLink
        :to="{ name: 'ingresar', query: ruta.query }"
        class="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
        >Ingresa</RouterLink
      >
    </p>
  </MarcoAcceso>
</template>
