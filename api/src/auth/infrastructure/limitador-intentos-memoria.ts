import type { Reloj } from '../../shared/application/reloj';
import type { LimitadorIntentos, ResultadoIntento } from '../application/puertos';

const MAXIMO_INTENTOS = 5;
const VENTANA_MS = 15 * 60_000;

interface Registro {
  intentos: number;
  venceEn: number;
}

/** Contador en memoria: válido para una sola instancia de la API. */
export class LimitadorIntentosMemoria implements LimitadorIntentos {
  private readonly registros = new Map<string, Registro>();

  constructor(private readonly reloj: Reloj) {}

  get cantidadClaves(): number {
    return this.registros.size;
  }

  consumir(clave: string): ResultadoIntento {
    const ahora = this.reloj.ahora().getTime();
    this.eliminarVencidos(ahora);

    const registro = this.registros.get(clave) ?? { intentos: 0, venceEn: ahora + VENTANA_MS };
    if (registro.intentos >= MAXIMO_INTENTOS) {
      return {
        permitido: false,
        reintentarEnSegundos: Math.ceil((registro.venceEn - ahora) / 1000),
      };
    }

    registro.intentos += 1;
    this.registros.set(clave, registro);
    return { permitido: true, reintentarEnSegundos: 0 };
  }

  limpiar(clave: string): void {
    this.registros.delete(clave);
  }

  /** La ventana es fija, así que el Map queda ordenado por vencimiento. */
  private eliminarVencidos(ahora: number): void {
    for (const [clave, registro] of this.registros) {
      if (registro.venceEn > ahora) return;
      this.registros.delete(clave);
    }
  }
}
