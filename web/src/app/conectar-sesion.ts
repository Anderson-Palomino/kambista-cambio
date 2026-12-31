import type { Router } from 'vue-router';
import { useSesionStore } from '@/auth/sesion.store';
import { configurarCliente } from '@/shared/api/cliente';

/** Une el cliente HTTP con la sesión y el router, sin que se conozcan entre sí. */
export function conectarSesion(router: Router): void {
  const sesion = useSesionStore();
  configurarCliente({
    obtenerToken: () => sesion.token,
    alVencerSesion: () => {
      sesion.vencer();
      void router.push({
        name: 'ingresar',
        query: { volver: router.currentRoute.value.fullPath },
      });
    },
  });
}
