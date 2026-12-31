import { ErrorApi } from './error-api';

const URL_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/v1';
const TIEMPO_MAXIMO_MS = 15_000;

interface Configuracion {
  obtenerToken(): string | null;
  alVencerSesion(): void;
}

let configuracion: Configuracion = { obtenerToken: () => null, alVencerSesion: () => {} };

/** La aplicación entrega aquí la sesión, para que este archivo no dependa de Pinia ni del router. */
export function configurarCliente(nueva: Configuracion): void {
  configuracion = nueva;
}

export interface OpcionesPeticion {
  metodo?: 'GET' | 'POST';
  cuerpo?: unknown;
  query?: Record<string, string>;
}

export async function pedir<T>(ruta: string, opciones: OpcionesPeticion = {}): Promise<T> {
  return (await pedirConCabeceras<T>(ruta, opciones)).datos;
}

/** Para listas por páginas: la API informa el total en una cabecera. */
export async function pedirPagina<T>(
  ruta: string,
  opciones: OpcionesPeticion = {},
): Promise<{ datos: T[]; total: number }> {
  const { datos, cabeceras } = await pedirConCabeceras<T[]>(ruta, opciones);
  return { datos, total: Number(cabeceras.get('X-Total-Count') ?? datos.length) };
}

async function pedirConCabeceras<T>(
  ruta: string,
  opciones: OpcionesPeticion,
): Promise<{ datos: T; cabeceras: Headers }> {
  const token = configuracion.obtenerToken();
  const { respuesta, texto } = await enviar(ruta, opciones, token);
  const cuerpo = leerJson(texto);

  if (respuesta.ok && cuerpo !== undefined) {
    return { datos: cuerpo as T, cabeceras: respuesta.headers };
  }

  // Un 401 de una sesión anterior no debe cerrar la que acaba de iniciar.
  if (respuesta.status === 401 && token && token === configuracion.obtenerToken()) {
    configuracion.alVencerSesion();
  }
  throw aErrorApi(respuesta, cuerpo);
}

async function enviar(ruta: string, opciones: OpcionesPeticion, token: string | null) {
  const query = opciones.query ? `?${new URLSearchParams(opciones.query)}` : '';
  const headers: Record<string, string> = {};
  if (opciones.cuerpo !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const respuesta = await fetch(`${URL_BASE}${ruta}${query}`, {
      method: opciones.metodo ?? 'GET',
      headers,
      body: opciones.cuerpo === undefined ? undefined : JSON.stringify(opciones.cuerpo),
      signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
    });
    return { respuesta, texto: await respuesta.text() };
  } catch {
    throw new ErrorApi({
      codigo: 'SIN_CONEXION',
      estado: 0,
      mensaje: 'No pudimos conectarnos. Revisa tu internet e inténtalo otra vez',
    });
  }
}

function leerJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}

function aErrorApi(respuesta: Response, cuerpo: unknown): ErrorApi {
  const { codigo, mensaje, detalles } = (cuerpo ?? {}) as {
    codigo?: string;
    mensaje?: string;
    detalles?: string[];
  };
  const espera = Number(respuesta.headers.get('Retry-After'));
  return new ErrorApi({
    codigo: codigo ?? 'SERVICIO_NO_DISPONIBLE',
    estado: respuesta.status,
    mensaje: mensaje ?? 'El servicio no está disponible. Inténtalo en unos minutos',
    detalles,
    reintentarEnSegundos: espera > 0 ? espera : undefined,
  });
}
