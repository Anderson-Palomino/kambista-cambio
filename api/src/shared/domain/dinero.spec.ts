import Decimal from 'decimal.js';
import { Dinero } from './dinero';
import { MontoInvalidoError } from './errores-dinero';

describe('Dinero', () => {
  it('redondea la mitad hacia arriba con decimales exactos', () => {
    expect(Dinero.redondear(new Decimal('3.505')).aNumero()).toBe(3.51);
    expect(Dinero.redondear(new Decimal('1.005')).aNumero()).toBe(1.01);
    expect(Dinero.redondear(new Decimal('26.7881')).aNumero()).toBe(26.79);
  });

  it('acepta el monto máximo y el mínimo', () => {
    expect(Dinero.crear(9999999.99).aNumero()).toBe(9999999.99);
    expect(Dinero.crear('0.01').aNumero()).toBe(0.01);
  });

  it.each([
    [0, 'mayor a cero'],
    [-1, 'mayor a cero'],
    [10.123, '2 decimales'],
    [10000000, '9,999,999.99'],
    [Number.NaN, 'número'],
    ['abc', 'número'],
  ])('rechaza %p con un mensaje específico', (valor, mensaje) => {
    expect(() => Dinero.crear(valor)).toThrow(MontoInvalidoError);
    expect(() => Dinero.crear(valor)).toThrow(mensaje);
  });

  it('reconoce un resultado que redondea a cero', () => {
    expect(Dinero.redondear(new Decimal('0.004')).esCero()).toBe(true);
    expect(Dinero.redondear(new Decimal('0.005')).esCero()).toBe(false);
  });
});
