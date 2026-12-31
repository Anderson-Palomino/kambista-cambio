import { TipoCambioNoDisponibleError } from '../domain/errores';
import { ConsultarTipoCambio } from './consultar-tipo-cambio';
import { crearTipoCambio, TiposCambioEnMemoria } from './dobles-prueba';

describe('ConsultarTipoCambio', () => {
  it('devuelve compra, venta y fecha del último tipo de cambio', async () => {
    const tipos = new TiposCambioEnMemoria();
    tipos.guardados.push(crearTipoCambio('3.4', '3.41'), crearTipoCambio('3.5', '3.506'));
    expect(await new ConsultarTipoCambio(tipos).ejecutar()).toEqual({
      compra: 3.5,
      venta: 3.506,
      fecha: '2026-12-30',
    });
  });

  it('avisa si todavía no hay ninguno', async () => {
    const consultar = new ConsultarTipoCambio(new TiposCambioEnMemoria());
    await expect(consultar.ejecutar()).rejects.toThrow(TipoCambioNoDisponibleError);
  });
});
