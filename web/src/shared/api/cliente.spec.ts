import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configurarCliente, pedir } from './cliente';
import { ErrorApi } from './error-api';

const json = (cuerpo: unknown, estado = 200, cabeceras = {}) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: cabeceras });

describe('cliente HTTP', () => {
  const consulta = vi.fn<typeof fetch>();
  const alVencerSesion = vi.fn();
  let token: string | null;

  beforeEach(() => {
    consulta.mockReset();
    alVencerSesion.mockReset();
    vi.stubGlobal('fetch', consulta);
    token = 'token-1';
    configurarCliente({ obtenerToken: () => token, alVencerSesion });
  });

  const capturar = (promesa: Promise<unknown>) =>
    promesa.then(
      () => Promise.reject(new Error('debió fallar')),
      (error: ErrorApi) => error,
    );

  it('envía el token, el cuerpo y los parámetros', async () => {
    consulta.mockResolvedValue(json({ ok: true }));
    await pedir('/prueba', { metodo: 'POST', cuerpo: { a: 1 }, query: { desde: '2026-12-01' } });
    const [url, opciones] = consulta.mock.calls[0];
    expect(url).toBe('http://localhost:3000/v1/prueba?desde=2026-12-01');
    expect(opciones).toMatchObject({ method: 'POST', body: '{"a":1}' });
    expect(new Headers(opciones?.headers).get('Authorization')).toBe('Bearer token-1');
  });

  it('traduce los errores de la API', async () => {
    const cuerpo = { codigo: 'DEMASIADOS_INTENTOS', mensaje: 'Espera un momento' };
    consulta.mockResolvedValue(json(cuerpo, 429, { 'Retry-After': '90' }));
    const error = await capturar(pedir('/auth/login', { metodo: 'POST' }));
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error).toMatchObject({
      codigo: 'DEMASIADOS_INTENTOS',
      message: 'Espera un momento',
      estado: 429,
      reintentarEnSegundos: 90,
      detalles: [],
    });
  });

  it('da un mensaje legible si la respuesta no es JSON', async () => {
    consulta.mockResolvedValue(new Response('<html>502</html>', { status: 502 }));
    expect(await capturar(pedir('/prueba'))).toMatchObject({
      estado: 502,
      message: 'El servicio no está disponible. Inténtalo en unos minutos',
    });
  });

  it('distingue la falta de conexión con estado 0', async () => {
    consulta.mockRejectedValue(new TypeError('Failed to fetch'));
    expect(await capturar(pedir('/prueba'))).toMatchObject({
      estado: 0,
      message: 'No pudimos conectarnos. Revisa tu internet e inténtalo otra vez',
    });
  });

  it('avisa que la sesión venció solo si había una', async () => {
    const cuerpo = { codigo: 'TOKEN_INVALIDO', mensaje: 'Venció' };
    consulta.mockImplementation(async () => json(cuerpo, 401));
    await capturar(pedir('/transactions'));
    expect(alVencerSesion).toHaveBeenCalledTimes(1);
    token = null;
    await capturar(pedir('/auth/login', { metodo: 'POST' }));
    expect(alVencerSesion).toHaveBeenCalledTimes(1);
  });

  it('no cierra una sesión nueva por un 401 de la anterior', async () => {
    consulta.mockImplementation(async () => {
      token = 'token-2';
      return json({ codigo: 'TOKEN_INVALIDO', mensaje: 'Venció' }, 401);
    });
    await capturar(pedir('/transactions'));
    expect(alVencerSesion).not.toHaveBeenCalled();
  });
});
