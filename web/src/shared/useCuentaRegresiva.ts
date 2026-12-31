import { computed, onScopeDispose, ref } from 'vue';

/** Cuenta con la hora real, para no atrasarse si el navegador frena una pestaña oculta. */
export function useCuentaRegresiva() {
  const segundos = ref(0);
  let terminaEn = 0;
  let temporizador: ReturnType<typeof setInterval> | undefined;

  function actualizar(): void {
    segundos.value = Math.max(0, Math.ceil((terminaEn - Date.now()) / 1000));
    if (segundos.value === 0) clearInterval(temporizador);
  }

  function iniciar(duracion: number): void {
    clearInterval(temporizador);
    terminaEn = Date.now() + duracion * 1000;
    temporizador = setInterval(actualizar, 1000);
    actualizar();
  }

  onScopeDispose(() => clearInterval(temporizador));

  const texto = computed(
    () => `${Math.floor(segundos.value / 60)}:${String(segundos.value % 60).padStart(2, '0')}`,
  );
  return { segundos, texto, iniciar };
}
