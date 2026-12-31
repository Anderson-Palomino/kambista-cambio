import type { Operacion } from '@/cambio/cambio.api';
import { pedir } from '@/shared/api/cliente';

export const consultarHistorial = (startDate: string, endDate: string) =>
  pedir<Operacion[]>('/transactions/history', { query: { startDate, endDate } });
