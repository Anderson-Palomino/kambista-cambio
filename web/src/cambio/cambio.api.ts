import { pedir } from '@/shared/api/cliente';
import type { Moneda } from '@/shared/dinero';

export interface TipoCambio {
  compra: number;
  venta: number;
  fecha: string;
}

export interface NuevaOperacion {
  monedaOrigen: Moneda;
  monedaDestino: Moneda;
  monto: number;
}

export interface Operacion extends NuevaOperacion {
  id: string;
  montoCambiado: number;
  tipoCambio: number;
  fecha: string;
}

export const consultarTipoCambio = () => pedir<TipoCambio>('/exchange-rate');

export const crearOperacion = (cuerpo: NuevaOperacion) =>
  pedir<Operacion>('/transactions', { metodo: 'POST', cuerpo });
