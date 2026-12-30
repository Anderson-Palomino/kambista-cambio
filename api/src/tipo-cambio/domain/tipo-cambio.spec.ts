import Decimal from 'decimal.js';
import { TipoCambioInvalidoError } from './errores';
import { TipoCambio } from './tipo-cambio';

const datos = {
  compra: new Decimal('3.5'),
  venta: new Decimal('3.506'),
  origen: 'SUNAT',
  fecha: '2026-12-30',
  obtenidoEn: new Date('2026-12-30T15:00:00Z'),
};

describe('TipoCambio', () => {
  it('conserva los decimales exactos', () => {
    expect(TipoCambio.crear(datos).venta.toString()).toBe('3.506');
  });

  it.each([
    ['compra en cero', { compra: new Decimal(0) }],
    ['venta negativa', { venta: new Decimal(-1) }],
    ['compra no numérica', { compra: new Decimal(NaN) }],
  ])('rechaza %s', (_caso, cambio) => {
    expect(() => TipoCambio.crear({ ...datos, ...cambio })).toThrow(TipoCambioInvalidoError);
  });
});
