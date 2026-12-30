import { Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import type { ActualizarTipoCambio } from '../application/actualizar-tipo-cambio';

const INTERVALO_MS = 30_000;

/** Actualiza el tipo de cambio al arrancar y cada 30 segundos. */
export class TipoCambioJob implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(TipoCambioJob.name);
  private temporizador?: NodeJS.Timeout;
  private enCurso = false;

  constructor(
    private readonly actualizar: ActualizarTipoCambio,
    private readonly habilitado: boolean,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.habilitado) return;
    this.temporizador = setInterval(() => void this.correr(), INTERVALO_MS);
    void this.correr();
  }

  onModuleDestroy(): void {
    clearInterval(this.temporizador);
  }

  private async correr(): Promise<void> {
    if (this.enCurso) return;
    this.enCurso = true;
    try {
      await this.actualizar.ejecutar();
    } catch (error) {
      // Se sigue operando con el último tipo guardado hasta el próximo ciclo.
      this.logger.warn(`No se actualizó el tipo de cambio: ${(error as Error).message}`);
    } finally {
      this.enCurso = false;
    }
  }
}
