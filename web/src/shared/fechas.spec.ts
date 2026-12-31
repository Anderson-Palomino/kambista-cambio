import { describe, expect, it } from 'vitest';
import { formatearDia, formatearFechaHora, hoyEnLima, restarDias } from './fechas';

describe('fechas', () => {
  it('usa el día de Lima aunque en UTC ya sea el siguiente', () => {
    expect(hoyEnLima(new Date('2026-12-31T04:30:00Z'))).toBe('2026-12-30');
  });

  it('resta días cruzando de mes y de año', () => {
    expect(restarDias('2027-01-05', 30)).toBe('2026-12-06');
  });

  it('muestra la hora de Lima', () => {
    expect(formatearFechaHora('2026-12-31T04:30:00Z')).toMatch(/30 dic.*2026.*11:30/);
  });

  it('muestra un día sin cambiarlo por la zona horaria', () => {
    expect(formatearDia('2026-12-30')).toMatch(/^30 dic.*2026$/);
  });
});
