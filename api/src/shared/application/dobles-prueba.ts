import type { Reloj } from './reloj';

/** Reloj controlado por las pruebas. */
export class RelojFijo implements Reloj {
  constructor(private instante = new Date('2026-12-30T15:00:00Z')) {}

  ahora(): Date {
    return this.instante;
  }

  avanzarMinutos(minutos: number): void {
    this.instante = new Date(this.instante.getTime() + minutos * 60_000);
  }
}
