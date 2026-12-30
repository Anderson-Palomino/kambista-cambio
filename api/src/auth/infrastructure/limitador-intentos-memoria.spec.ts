import { RelojFijo } from '../../shared/application/dobles-prueba';
import { LimitadorIntentosMemoria } from './limitador-intentos-memoria';

describe('LimitadorIntentosMemoria', () => {
  it('elimina las entradas vencidas para no crecer sin límite', () => {
    const reloj = new RelojFijo();
    const limitador = new LimitadorIntentosMemoria(reloj);
    for (let i = 0; i < 100; i++) limitador.consumir(`clave-${i}`);
    expect(limitador.cantidadClaves).toBe(100);
    reloj.avanzarMinutos(15);
    limitador.consumir('nueva');
    expect(limitador.cantidadClaves).toBe(1);
  });

  it('informa los segundos que faltan para reintentar', () => {
    const reloj = new RelojFijo();
    const limitador = new LimitadorIntentosMemoria(reloj);
    for (let i = 0; i < 5; i++) expect(limitador.consumir('a').permitido).toBe(true);
    reloj.avanzarMinutos(5);
    expect(limitador.consumir('a')).toEqual({ permitido: false, reintentarEnSegundos: 600 });
  });
});
