import { enableAutoUnmount, flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, vi } from 'vitest';
import { createMemoryHistory, type Router } from 'vue-router';
import App from '@/app/App.vue';
import { conectarSesion } from '@/app/conectar-sesion';
import { crearRouter } from '@/app/router';

enableAutoUnmount(afterEach);

export const JUAN = { id: 'u1', nombre: 'Juan Pérez', email: 'juan@example.com', rol: 'user' };

export function guardarSesion(): void {
  sessionStorage.setItem('vuelto.sesion', JSON.stringify({ token: 'token-1', usuario: JUAN }));
}

type Respuesta = [estado: number, cuerpo: unknown, cabeceras?: Record<string, string>];
type Manejador = (peticion: {
  cuerpo: unknown;
  query: URLSearchParams;
}) => Respuesta | Promise<Respuesta>;

/** Reemplaza fetch por una API simulada. Las claves son como "POST /auth/login". */
export function simularApi(rutas: Record<string, Manejador>) {
  const llamadas: { ruta: string; cuerpo: unknown; query: URLSearchParams }[] = [];
  vi.stubGlobal('fetch', async (entrada: string, opciones: RequestInit = {}) => {
    const url = new URL(entrada);
    const ruta = `${opciones.method ?? 'GET'} ${url.pathname.replace('/v1', '')}`;
    const cuerpo = opciones.body ? JSON.parse(String(opciones.body)) : undefined;
    llamadas.push({ ruta, cuerpo, query: url.searchParams });
    const manejador = rutas[ruta];
    if (!manejador) throw new Error(`Llamada no simulada: ${ruta}`);
    const [estado, respuesta, cabeceras] = await manejador({ cuerpo, query: url.searchParams });
    return new Response(JSON.stringify(respuesta), { status: estado, headers: cabeceras });
  });
  return {
    llamadas,
    a: (ruta: string) => llamadas.filter((llamada) => llamada.ruta === ruta),
  };
}

/** Espera las respuestas simuladas y las páginas que el router carga bajo demanda. */
export async function asentar(): Promise<void> {
  await flushPromises();
  await vi.dynamicImportSettled();
  await flushPromises();
}

/** Monta la aplicación completa en una ruta, como la abriría una persona. */
export async function montarApp(ruta: string): Promise<{ app: VueWrapper; router: Router }> {
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = crearRouter(createMemoryHistory());
  conectarSesion(router);
  await router.push(ruta);
  const app = mount(App, { global: { plugins: [pinia, router] }, attachTo: document.body });
  await asentar();
  return { app, router };
}

/** Busca un campo por el texto visible de su etiqueta. */
export function campo(app: VueWrapper, etiqueta: string) {
  const label = app.findAll('label').find((l) => l.text() === etiqueta);
  if (!label) throw new Error(`No existe el campo "${etiqueta}"`);
  return app.get<HTMLInputElement>(`[id="${label.attributes('for')}"]`);
}

export function boton(app: VueWrapper, texto: string | RegExp) {
  const encontrado = app
    .findAll<HTMLButtonElement>('button')
    .find((b) => (typeof texto === 'string' ? b.text() === texto : texto.test(b.text())));
  if (!encontrado) throw new Error(`No existe el botón "${texto}"`);
  return encontrado;
}
