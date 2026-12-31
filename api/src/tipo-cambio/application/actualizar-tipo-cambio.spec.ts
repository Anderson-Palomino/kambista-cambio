import Decimal from 'decimal.js';
import { RelojFijo } from '../../shared/application/dobles-prueba';
import { ActualizarTipoCambio } from './actualizar-tipo-cambio';
import { TiposCambioEnMemoria } from './dobles-prueba';

const datos = {
  compra: new Decimal('3.5'),
  venta: new Decimal('3.506'),
  origen: 'SUNAT',
  fecha: '2026-12-30',
};

describe('ActualizarTipoCambio', () => {
  it('guarda lo consultado con la hora en que se obtuvo', async () => {
    const tipos = new TiposCambioEnMemoria();
    const reloj = new RelojFijo();
    await new ActualizarTipoCambio({ consultar: async () => datos }, tipos, reloj).ejecutar();
    expect(tipos.guardados).toHaveLength(1);
    expect(tipos.guardados[0]).toMatchObject({ ...datos, obtenidoEn: reloj.ahora() });
  });

  it('no guarda nada si el proveedor falla', async () => {
    const tipos = new TiposCambioEnMemoria();
    const proveedor = { consultar: () => Promise.reject(new Error('caído')) };
    const actualizar = new ActualizarTipoCambio(proveedor, tipos, new RelojFijo());
    await expect(actualizar.ejecutar()).rejects.toThrow('caído');
    expect(tipos.guardados).toHaveLength(0);
  });

  it('no guarda un tipo de cambio en cero', async () => {
    const tipos = new TiposCambioEnMemoria();
    const proveedor = { consultar: async () => ({ ...datos, venta: new Decimal(0) }) };
    const actualizar = new ActualizarTipoCambio(proveedor, tipos, new RelojFijo());
    await expect(actualizar.ejecutar()).rejects.toThrow();
    expect(tipos.guardados).toHaveLength(0);
  });
});
