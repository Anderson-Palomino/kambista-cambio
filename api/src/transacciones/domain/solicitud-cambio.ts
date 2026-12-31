import Decimal from 'decimal.js';
import { Dinero } from '../../shared/domain/dinero';
import type { Moneda } from '../../shared/domain/moneda';
import type { TipoCambio } from '../../tipo-cambio/domain/tipo-cambio';
import { MonedasIgualesError, ResultadoCeroError } from './errores';

export interface DatosSolicitud {
  id: string;
  usuarioId: string;
  monedaOrigen: Moneda;
  monedaDestino: Moneda;
  monto: number;
  tipoCambio: TipoCambio;
  fecha: Date;
}

export interface EstadoSolicitud {
  readonly id: string;
  readonly usuarioId: string;
  readonly monedaOrigen: Moneda;
  readonly monedaDestino: Moneda;
  readonly monto: Dinero;
  readonly montoCambiado: Dinero;
  /** Valor aplicado: venta de USD a PEN, compra de PEN a USD. */
  readonly tipoCambio: Decimal;
  readonly fecha: Date;
}

/** Operación de cambio. Calcula su resultado y no puede existir en un estado inválido. */
export class SolicitudCambio implements EstadoSolicitud {
  readonly id: string;
  readonly usuarioId: string;
  readonly monedaOrigen: Moneda;
  readonly monedaDestino: Moneda;
  readonly monto: Dinero;
  readonly montoCambiado: Dinero;
  readonly tipoCambio: Decimal;
  readonly fecha: Date;

  private constructor(estado: EstadoSolicitud) {
    this.id = estado.id;
    this.usuarioId = estado.usuarioId;
    this.monedaOrigen = estado.monedaOrigen;
    this.monedaDestino = estado.monedaDestino;
    this.monto = estado.monto;
    this.montoCambiado = estado.montoCambiado;
    this.tipoCambio = estado.tipoCambio;
    this.fecha = estado.fecha;
  }

  static crear({ monto: entrada, tipoCambio, ...datos }: DatosSolicitud): SolicitudCambio {
    if (datos.monedaOrigen === datos.monedaDestino) throw new MonedasIgualesError();

    const monto = Dinero.crear(entrada);
    const vendeDolares = datos.monedaOrigen === 'USD';
    const aplicado = vendeDolares ? tipoCambio.venta : tipoCambio.compra;
    const montoCambiado = Dinero.redondear(
      vendeDolares ? monto.valor.times(aplicado) : monto.valor.dividedBy(aplicado),
    );
    if (montoCambiado.esCero()) throw new ResultadoCeroError();

    return new SolicitudCambio({ ...datos, monto, montoCambiado, tipoCambio: aplicado });
  }

  /** Rehace una solicitud ya guardada, sin volver a calcularla. */
  static reconstruir(estado: EstadoSolicitud): SolicitudCambio {
    return new SolicitudCambio(estado);
  }
}
