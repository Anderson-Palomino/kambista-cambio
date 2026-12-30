import { RangoFechasInvalidoError } from './errores';
import { RangoFechas } from './rango-fechas';

describe('RangoFechas', () => {
  it('abarca el día completo en hora de Lima', () => {
    const { desde, hasta } = RangoFechas.crear('2026-12-30', '2026-12-30');
    expect(desde.toISOString()).toBe('2026-12-30T05:00:00.000Z');
    expect(hasta.toISOString()).toBe('2026-12-31T05:00:00.000Z');
    const casiMedianoche = new Date('2026-12-31T04:30:00Z'); // 11:30 p. m. en Lima
    expect(casiMedianoche >= desde && casiMedianoche < hasta).toBe(true);
  });

  it.each([
    ['un día que no existe', '2026-02-30', '2026-03-01'],
    ['otro formato', '30/12/2026', '2026-12-31'],
    ['un inicio posterior al fin', '2026-12-31', '2026-12-30'],
  ])('rechaza %s', (_caso, inicio, fin) => {
    expect(() => RangoFechas.crear(inicio, fin)).toThrow(RangoFechasInvalidoError);
  });
});
