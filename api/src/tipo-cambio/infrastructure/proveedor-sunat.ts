import Decimal from 'decimal.js';
import type { ProveedorTipoCambio } from '../application/proveedor-tipo-cambio';
import type { DatosTipoCambio } from '../domain/tipo-cambio';

const TIEMPO_MAXIMO_MS = 10_000;

interface RespuestaSunat {
  compra: number;
  venta: number;
  origen: string;
  moneda: string;
  fecha: string;
}

/** Adaptador de apis.net.pe. No confía en la respuesta: la valida antes de entregarla. */
export class ProveedorSunat implements ProveedorTipoCambio {
  constructor(
    private readonly url: string,
    private readonly consultarHttp: typeof fetch = fetch,
    private readonly tiempoMaximoMs = TIEMPO_MAXIMO_MS,
  ) {}

  async consultar(): Promise<DatosTipoCambio> {
    const cuerpo = await this.descargar();
    if (!esRespuestaSunat(cuerpo)) {
      throw new Error('El proveedor respondió con un formato inesperado');
    }
    return {
      compra: new Decimal(cuerpo.compra),
      venta: new Decimal(cuerpo.venta),
      origen: cuerpo.origen,
      fecha: cuerpo.fecha,
    };
  }

  private async descargar(): Promise<unknown> {
    const signal = AbortSignal.timeout(this.tiempoMaximoMs);
    try {
      const respuesta = await this.consultarHttp(this.url, { signal });
      if (!respuesta.ok) throw new Error(`El proveedor respondió HTTP ${respuesta.status}`);
      return await respuesta.json();
    } catch (error) {
      if (signal.aborted) {
        throw new Error(`El proveedor no respondió en ${this.tiempoMaximoMs} ms`);
      }
      if (error instanceof SyntaxError) throw new Error('El proveedor no respondió con JSON');
      throw error;
    }
  }
}

function esRespuestaSunat(cuerpo: unknown): cuerpo is RespuestaSunat {
  if (typeof cuerpo !== 'object' || cuerpo === null) return false;
  const { compra, venta, origen, moneda, fecha } = cuerpo as Partial<RespuestaSunat>;
  return (
    typeof compra === 'number' &&
    typeof venta === 'number' &&
    typeof origen === 'string' &&
    typeof fecha === 'string' &&
    moneda === 'USD'
  );
}
