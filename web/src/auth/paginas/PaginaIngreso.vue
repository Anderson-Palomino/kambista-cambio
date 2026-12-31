<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { destinoSeguro } from '@/app/router';
import AvisoError from '@/shared/componentes/AvisoError.vue';
import BotonPrincipal from '@/shared/componentes/BotonPrincipal.vue';
import CampoTexto from '@/shared/componentes/CampoTexto.vue';
import { enfocarPrimerError } from '@/shared/enfocar-error';
import MarcoAcceso from '../componentes/MarcoAcceso.vue';
import { useSesionStore } from '../sesion.store';
import { useFormularioIngreso } from '../useFormularioIngreso';

const sesion = useSesionStore();
const router = useRouter();
const ruta = useRoute();
const formulario = useTemplateRef<HTMLFormElement>('formulario');
const { datos, errores, errorGeneral, enviando, bloqueado, espera, enviar } =
  useFormularioIngreso();

async function ingresar() {
  if (await enviar()) await router.push(destinoSeguro(ruta.query.volver));
  else await enfocarPrimerError(formulario.value);
}
</script>

<template>
  <MarcoAcceso titulo="Ingresa a tu cuenta">
    <p v-if="sesion.aviso" role="status" class="mb-5 border-l-4 border-soles pl-3 font-medium">
      {{ sesion.aviso }}
    </p>
    <form ref="formulario" class="grid gap-5" novalidate @submit.prevent="ingresar">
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
        autocomplete="current-password"
        :error="errores.password"
      />
      <AvisoError v-if="errorGeneral" :mensaje="errorGeneral" />
      <!-- La cuenta va fuera del aviso: un lector de pantalla la repetiría cada segundo. -->
      <div v-if="bloqueado">
        <AvisoError
          mensaje="Hiciste demasiados intentos. Espera un momento para volver a ingresar"
        />
        <p class="mt-2 font-medium">
          Podrás intentarlo en <span class="tabular-nums">{{ espera }}</span>
        </p>
      </div>
      <BotonPrincipal :cargando="enviando" :disabled="bloqueado">
        {{ enviando ? 'Ingresando…' : 'Ingresar' }}
      </BotonPrincipal>
    </form>
    <p class="mt-6">
      ¿Primera vez aquí?
      <RouterLink
        :to="{ name: 'registro', query: ruta.query }"
        class="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
        >Crea tu cuenta</RouterLink
      >
    </p>
  </MarcoAcceso>
</template>
