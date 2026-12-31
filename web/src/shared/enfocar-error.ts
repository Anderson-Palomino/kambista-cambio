import { nextTick } from 'vue';

/** Lleva el foco al primer campo con error, para corregirlo sin buscarlo. */
export async function enfocarPrimerError(formulario: HTMLElement | null): Promise<void> {
  await nextTick();
  formulario?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}
