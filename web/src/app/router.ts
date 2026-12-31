import { createRouter, type RouterHistory, type RouteRecordRaw } from 'vue-router';
import { useSesionStore } from '@/auth/sesion.store';
import LayoutProtegido from './LayoutProtegido.vue';

declare module 'vue-router' {
  interface RouteMeta {
    titulo?: string;
    protegida?: boolean;
  }
}

const rutas: RouteRecordRaw[] = [
  {
    path: '/ingresar',
    name: 'ingresar',
    component: () => import('@/auth/paginas/PaginaIngreso.vue'),
    meta: { titulo: 'Ingresar' },
  },
  {
    path: '/registro',
    name: 'registro',
    component: () => import('@/auth/paginas/PaginaRegistro.vue'),
    meta: { titulo: 'Crear cuenta' },
  },
  {
    path: '/',
    component: LayoutProtegido,
    meta: { protegida: true },
    children: [
      { path: '', redirect: { name: 'cambiar' } },
      {
        path: 'cambiar',
        name: 'cambiar',
        component: () => import('@/cambio/PaginaCambiar.vue'),
        meta: { titulo: 'Cambiar' },
      },
      {
        path: 'historial',
        name: 'historial',
        component: () => import('@/historial/PaginaHistorial.vue'),
        meta: { titulo: 'Historial' },
      },
    ],
  },
  { path: '/:resto(.*)*', redirect: { name: 'cambiar' } },
];

export function crearRouter(history: RouterHistory) {
  const router = createRouter({ history, routes: rutas });

  router.beforeEach((destino) => {
    const { autenticado } = useSesionStore();
    if (destino.meta.protegida && !autenticado) {
      return { name: 'ingresar', query: { volver: destino.fullPath } };
    }
    if (!destino.meta.protegida && autenticado) return { name: 'cambiar' };
  });

  router.afterEach((destino, _origen, fallo) => {
    if (fallo) return;
    document.title = destino.meta.titulo ? `${destino.meta.titulo} | Vuelto` : 'Vuelto';
  });

  return router;
}

/** Acepta solo rutas internas: "volver" llega en la URL y cualquiera puede alterarlo. */
export function destinoSeguro(volver: unknown): string {
  return typeof volver === 'string' && /^\/(?![/\\])/.test(volver) ? volver : '/cambiar';
}
