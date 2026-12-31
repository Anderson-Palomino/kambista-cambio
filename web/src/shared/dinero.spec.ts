import Decimal from 'decimal.js';
import { describe, expect, it } from 'vitest';
import { cotizar, formatearMonto, validarMonto } from './dinero';

describe('validarMonto', () => {
  it.each([
    ['', 'Ingresa un monto'],
    ['   ', 'Ingresa un monto'],
    ['0', 'El monto debe ser mayor a cero'],
    ['0.00', 'El monto debe ser mayor a cero'],
    ['1.234', 'Usa como máximo 2 decimales'],
    ['1.000', 'Usa como máximo 2 decimales'],
    ['1.230', 'Usa como máximo 2 decimales'],
    ['0,500', 'Escribe el monto como 1,000.50'],
    ['10000000', 'El monto máximo es 9,999,999.99'],
    ['abc', 'Escribe el monto como 1,000.50'],
    ['1.000,50', 'Escribe el monto como 1,000.50'],
    ['10,50', 'Escribe el monto como 1,000.50'],
    ['-5', 'Escribe el monto como 1,000.50'],
    ['1e3', 'Escribe el monto como 1,000.50'],
    ['.', 'Escribe el monto como 1,000.50'],
  ])('rechaza "%s": %s', (texto, error) => {
    expect(validarMonto(texto, 'PEN')).toEqual({ error });
  });

  it.each([
    ['100', '100'],
    ['1,000.50', '1000.5'],
    ['S/ 1000', '1000'],
    ['S/.50', '50'],
    ['S/. 1,000.50', '1000.5'],
    ['.5', '0.5'],
    ['5.', '5'],
    ['9999999.99', '9999999.99'],
  ])('entiende "%s"', (texto, esperado) => {
    const resultado = validarMonto(texto, 'PEN');
    expect('monto' in resultado && resultado.monto.toString()).toBe(esperado);
  });
});

describe('validarMonto con el símbolo de una moneda', () => {
  it.each(['US$ 25.5', '$25.5', 'us$25.5'])(
    'acepta el símbolo del dólar si se envían dólares (caso %#)',
    (texto) => {
      const resultado = validarMonto(texto, 'USD');
      expect('monto' in resultado && resultado.monto.toString()).toBe('25.5');
    },
  );

  it.each([
    ['US$ 100', 'PEN', 'Escribiste un monto en dólares, pero elegiste soles. Revisa la moneda'],
    ['$100', 'PEN', 'Escribiste un monto en dólares, pero elegiste soles. Revisa la moneda'],
    ['S/ 100', 'USD', 'Escribiste un monto en soles, pero elegiste dólares. Revisa la moneda'],
    ['S/.100', 'USD', 'Escribiste un monto en soles, pero elegiste dólares. Revisa la moneda'],
  ] as const)('no convierte un monto escrito en otra moneda (caso %#)', (texto, moneda, error) => {
    expect(validarMonto(texto, moneda)).toEqual({ error, monedaDistinta: true });
  });
});

describe('cotizar', () => {
  const tipo = { compra: 3.733, venta: 3.739 };

  it('multiplica por la compra de USD a PEN', () => {
    const { recibe, tipoAplicado } = cotizar(new Decimal(100), 'USD', tipo);
    expect(recibe.toFixed(2)).toBe('373.30');
    expect(tipoAplicado).toBe(3.733);
  });

  it('divide entre la venta de PEN a USD', () => {
    const { recibe, tipoAplicado } = cotizar(new Decimal(100), 'PEN', tipo);
    expect(recibe.toFixed(2)).toBe('26.75');
    expect(tipoAplicado).toBe(3.739);
  });

  it('redondea la mitad hacia arriba, igual que la API', () => {
    const { recibe } = cotizar(new Decimal(1), 'USD', { compra: 3.505, venta: 3.51 });
    expect(recibe.toFixed(2)).toBe('3.51');
  });
});

describe('formatearMonto', () => {
  it('usa el símbolo de cada moneda y separa los miles', () => {
    expect(formatearMonto(1000, 'PEN')).toBe('S/ 1,000.00');
    expect(formatearMonto(new Decimal('9999999.99'), 'USD')).toBe('US$ 9,999,999.99');
  });
});
