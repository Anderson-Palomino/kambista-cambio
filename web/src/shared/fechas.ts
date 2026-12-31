const ZONA = 'America/Lima';

/** Fecha de hoy en Lima como YYYY-MM-DD, sin importar la zona horaria del equipo. */
export function hoyEnLima(ahora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(ahora);
}

export function restarDias(fecha: string, dias: number): string {
  const resultado = new Date(`${fecha}T00:00:00Z`);
  resultado.setUTCDate(resultado.getUTCDate() - dias);
  return resultado.toISOString().slice(0, 10);
}

const formatoFechaHora = new Intl.DateTimeFormat('es-PE', {
  timeZone: ZONA,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export function formatearFechaHora(iso: string): string {
  return formatoFechaHora.format(new Date(iso));
}

const formatoDia = new Intl.DateTimeFormat('es-PE', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** Muestra una fecha YYYY-MM-DD sin correrla por la zona horaria. */
export function formatearDia(fecha: string): string {
  return formatoDia.format(new Date(`${fecha}T00:00:00Z`));
}
