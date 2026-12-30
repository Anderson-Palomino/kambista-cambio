import { RangoFechasInvalidoError } from './errores';

const FORMATO = /^\d{4}-\d{2}-\d{2}$/;
const DIA_MS = 24 * 60 * 60 * 1000;

/** Días completos en hora de Lima, que usa UTC-5 todo el año. */
export class RangoFechas {
  private constructor(
    readonly desde: Date,
    /** Exclusivo: inicio del día siguiente al último. */
    readonly hasta: Date,
  ) {}

  static crear(startDate: string, endDate: string): RangoFechas {
    const desde = inicioDelDia(startDate, 'startDate');
    const ultimoDia = inicioDelDia(endDate, 'endDate');
    if (desde > ultimoDia) {
      throw new RangoFechasInvalidoError('La fecha inicial no puede ser posterior a la final');
    }
    return new RangoFechas(desde, new Date(ultimoDia.getTime() + DIA_MS));
  }
}

function inicioDelDia(texto: string, campo: string): Date {
  const enUtc = new Date(`${texto}T00:00:00Z`);
  // JavaScript convierte el 30 de febrero en 2 de marzo: se compara para detectarlo.
  const existe =
    FORMATO.test(texto) && !Number.isNaN(enUtc.getTime()) && enUtc.toISOString().startsWith(texto);
  if (!existe) {
    throw new RangoFechasInvalidoError(`${campo} debe ser una fecha válida con formato YYYY-MM-DD`);
  }
  return new Date(`${texto}T00:00:00-05:00`);
}
