import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { simularApi } from '@/pruebas/montar-app';
import { useTipoCambioStore } from './tipo-cambio.store';
import { useCotizador } from './useCotizador';

const operacion = (cambio = {}) => ({
  id: 'op-1',
  monedaOrigen: 'USD',
  monedaDestino: 'PEN',
  monto: 100,
  montoCambiado: 373.9,
  tipoCambio: 3.739,
  fecha: '2026-12-31T15:00:00.000Z',
  ...cambio,
});

describe('useCotizador', () => {
  let tipo: ReturnType<typeof useTipoCambioStore>;

  beforeEach(() => {
    setActivePinia(createPinia());
    tipo = useTipoCambioStore();
    tipo.tipo = { compra: 3.733, venta: 3.739, fecha: '2026-12-31' };
    tipo.estado = 'listo';
  });

  const cotizador = (monto = '100') => {
    const c = useCotizador();
    c.origen.value = 'USD';
    c.destino.value = 'PEN';
    c.textoMonto.value = monto;
    return c;
  };

  it('cotiza mientras se escribe, sin llamar a la API', () => {
    const api = simularApi({});
    const c = cotizador();
    expect(c.recibe.value?.toFixed(2)).toBe('373.90');
    c.textoMonto.value = '200';
    expect(c.recibe.value?.toFixed(2)).toBe('747.80');
    expect(api.llamadas).toHaveLength(0);
  });

  it('invierte las monedas y conserva el monto', () => {
    const c = cotizador();
    c.invertir();
    expect([c.origen.value, c.destino.value, c.textoMonto.value]).toEqual(['PEN', 'USD', '100']);
    expect(c.recibe.value?.toFixed(2)).toBe('26.79');
  });

  it('avisa si las monedas son iguales y no cotiza', () => {
    const c = cotizador();
    c.destino.value = 'USD';
    expect(c.errorMonedas.value).toBe('Elige dos monedas distintas');
    expect(c.recibe.value).toBeNull();
  });

  it('no muestra el error del monto hasta salir del campo, y luego lo corrige en vivo', () => {
    const c = cotizador('1.234');
    expect(c.errorMonto.value).toBe('');
    c.salirDelMonto();
    expect(c.errorMonto.value).toBe('Usa como máximo 2 decimales');
    c.textoMonto.value = '1.23';
    expect(c.errorMonto.value).toBe('');
  });

  it('avisa de inmediato si el símbolo es de otra moneda, y se resuelve al elegirla', async () => {
    const api = simularApi({});
    const c = cotizador('S/ 100');
    expect(c.errorMonto.value).toBe(
      'Escribiste un monto en soles, pero elegiste dólares. Revisa la moneda',
    );
    expect(c.recibe.value).toBeNull();
    c.salirDelMonto();
    expect(c.textoMonto.value).toBe('S/ 100');
    await c.confirmar();
    expect(api.llamadas).toHaveLength(0);

    c.invertir();
    expect(c.errorMonto.value).toBe('');
    expect(c.recibe.value?.toFixed(2)).toBe('26.79');
  });

  it('ordena el monto al salir del campo', () => {
    const c = cotizador('1000.5');
    c.salirDelMonto();
    expect(c.textoMonto.value).toBe('1,000.50');
  });

  it('rechaza un monto que daría 0.00', async () => {
    const api = simularApi({});
    const c = cotizador('0.01');
    c.invertir();
    await c.confirmar();
    expect(c.errorMonto.value).toBe('El monto es muy pequeño: recibirías 0.00');
    expect(api.llamadas).toHaveLength(0);
  });

  it('no envía un formulario vacío', async () => {
    const api = simularApi({});
    const c = cotizador('');
    await c.confirmar();
    expect(c.errorMonto.value).toBe('Ingresa un monto');
    expect(api.llamadas).toHaveLength(0);
  });

  it('crea una sola operación aunque se confirme dos veces', async () => {
    const api = simularApi({ 'POST /transactions': () => [201, operacion()] });
    const c = cotizador();
    await Promise.all([c.confirmar(), c.confirmar()]);
    expect(api.llamadas).toHaveLength(1);
    expect(api.llamadas[0].cuerpo).toEqual({
      monedaOrigen: 'USD',
      monedaDestino: 'PEN',
      monto: 100,
    });
    expect(c.operacion.value).toEqual(operacion());
    expect(c.tipoVario.value).toBe(false);
  });

  it('avisa si la API aplicó un tipo distinto del cotizado', async () => {
    simularApi({
      'POST /transactions': () => [201, operacion({ tipoCambio: 3.75, montoCambiado: 375 })],
    });
    const c = cotizador();
    await c.confirmar();
    expect(c.operacion.value?.montoCambiado).toBe(375);
    expect(c.tipoVario.value).toBe(true);
  });

  it.each([201, 500, 502, 503, 504])(
    'ante un %i no asegura que la operación haya fallado',
    async (estado) => {
      simularApi({ 'POST /transactions': () => [estado, undefined] });
      const c = cotizador();
      await c.confirmar();
      expect(c.resultadoIncierto.value).toBe(true);
    },
  );

  it('sin respuesta pide revisar el historial antes de repetir', async () => {
    simularApi({ 'POST /transactions': () => Promise.reject(new TypeError('sin red')) });
    const c = cotizador();
    await c.confirmar();
    expect(c.resultadoIncierto.value).toBe(true);
    expect(c.errorEnvio.value).toBe(
      'No sabemos si la operación se registró. Revisa tu historial antes de repetirla',
    );
  });

  it('muestra el mensaje de la API ante un rechazo', async () => {
    simularApi({
      'POST /transactions': () => [422, { codigo: 'MONTO_INVALIDO', mensaje: 'Monto inválido' }],
    });
    const c = cotizador();
    await c.confirmar();
    expect(c.errorEnvio.value).toBe('Monto inválido');
    expect(c.resultadoIncierto.value).toBe(false);
  });

  it('si aún no hay tipo de cambio, la operación no se registró y puede repetirse', async () => {
    simularApi({
      'POST /transactions': () => [
        503,
        { codigo: 'TIPO_CAMBIO_NO_DISPONIBLE', mensaje: 'Todavía no hay un tipo de cambio' },
      ],
    });
    const c = cotizador();
    await c.confirmar();
    expect(c.errorEnvio.value).toBe('Todavía no hay un tipo de cambio');
    expect(c.resultadoIncierto.value).toBe(false);
  });

  it('deja todo listo para otra operación', async () => {
    simularApi({ 'POST /transactions': () => [201, operacion()] });
    const c = cotizador();
    await c.confirmar();
    c.otraOperacion();
    expect(c.operacion.value).toBeNull();
    expect(c.textoMonto.value).toBe('');
    expect(c.errorMonto.value).toBe('');
  });
});
