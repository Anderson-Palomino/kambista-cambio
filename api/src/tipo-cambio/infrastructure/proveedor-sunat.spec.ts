import { ProveedorSunat } from './proveedor-sunat';

const RESPUESTA_REAL =
  '{"origen":"SUNAT","compra":3.500,"venta":3.506,"moneda":"USD","fecha":"2026-12-30"}';

const crear = (respuesta: () => Promise<Response>) =>
  new ProveedorSunat('http://proveedor.prueba', respuesta as typeof fetch);

describe('ProveedorSunat', () => {
  it('interpreta la respuesta real de SUNAT', async () => {
    const datos = await crear(async () => new Response(RESPUESTA_REAL)).consultar();
    expect(datos.compra.toString()).toBe('3.5');
    expect(datos.venta.toString()).toBe('3.506');
    expect(datos).toMatchObject({ origen: 'SUNAT', fecha: '2026-12-30' });
  });

  it.each([
    ['HTTP 429', new Response('<html></html>', { status: 429 }), 'HTTP 429'],
    ['HTML con estado 200', new Response('<html></html>'), 'JSON'],
    ['campos ausentes', new Response('{"compra":3.5}'), 'formato'],
    ['valores que no son números', new Response('{"compra":"x","venta":3.5}'), 'formato'],
    ['un JSON nulo', new Response('null'), 'formato'],
    ['otra moneda', new Response(RESPUESTA_REAL.replace('"USD"', '"EUR"')), 'formato'],
  ])('rechaza %s', async (_caso, respuesta, mensaje) => {
    await expect(crear(async () => respuesta).consultar()).rejects.toThrow(mensaje);
  });

  it('abandona la consulta si el proveedor no responde a tiempo', async () => {
    const colgado = ((_url: string, opciones: RequestInit) =>
      new Promise((_resolver, rechazar) => {
        opciones.signal!.addEventListener('abort', () => rechazar(opciones.signal!.reason));
      })) as unknown as typeof fetch;
    const proveedor = new ProveedorSunat('http://proveedor.prueba', colgado, 20);
    await expect(proveedor.consultar()).rejects.toThrow('no respondió');
  });
});
