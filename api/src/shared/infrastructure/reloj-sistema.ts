import type { Reloj } from '../application/reloj';

export class RelojSistema implements Reloj {
  ahora(): Date {
    return new Date();
  }
}
