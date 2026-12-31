import { onScopeDispose, readonly, ref, watch } from 'vue';

/** Copia un texto cuando deja de cambiar, para anunciarlo una vez y no con cada tecla. */
export function useTextoPausado(fuente: () => string, esperaMs = 700) {
  const texto = ref('');
  let temporizador: ReturnType<typeof setTimeout> | undefined;

  watch(fuente, (nuevo) => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => (texto.value = nuevo), esperaMs);
  });
  onScopeDispose(() => clearTimeout(temporizador));

  return readonly(texto);
}
