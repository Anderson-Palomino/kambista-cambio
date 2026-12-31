import type { Operacion } from '@/cambio/cambio.api';
import { pedirPagina } from '@/shared/api/cliente';

export const POR_PAGINA = 20;

export const consultarHistorial = (startDate: string, endDate: string, pagina: number) =>
  pedirPagina<Operacion>('/transactions/history', {
    query: { startDate, endDate, page: String(pagina), limit: String(POR_PAGINA) },
  });
