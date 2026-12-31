import { MontoInvalidoError } from '../../shared/domain/errores-dinero';
import { crearTipoCambio } from '../../tipo-cambio/application/dobles-prueba';
import { MonedasIgualesError, ResultadoCeroError } from './errores';
import { DatosSolicitud, SolicitudCambio } from './solicitud-cambio';

const crear = (cambio: Partial<DatosSolicitud> = {}) =>
  SolicitudCambio.crear({
    id: 'solicitud-1',
    usuarioId: 'usuario-1',
    monedaOrigen: 'USD',
    monedaDestino: 'PEN',
    monto: 100,
    tipoCambio: crearTipoCambio('3.733', '3.739'),
    fecha: new Date('2026-12-30T15:00:00Z'),
    ...cambio,
  });

describe('SolicitudCambio', () => {
  it('multiplica por la compra de USD a PEN', () => {
    const solicitud = crear();
    expect(solicitud.montoCambiado.aNumero()).toBe(373.3);
    expect(solicitud.tipoCambio.toNumber()).toBe(3.733);
  });

  it('divide entre la venta de PEN a USD', () => {
    const solicitud = crear({ monedaOrigen: 'PEN', monedaDestino: 'USD' });
    expect(solicitud.montoCambiado.aNumero()).toBe(26.75);
    expect(solicitud.tipoCambio.toNumber()).toBe(3.739);
  });

  it('redondea la mitad hacia arriba', () => {
    const tipoCambio = crearTipoCambio('3.505', '3.51');
    expect(crear({ monto: 1, tipoCambio }).montoCambiado.aNumero()).toBe(3.51);
  });

  it('rechaza monedas iguales', () => {
    expect(() => crear({ monedaDestino: 'USD' })).toThrow(MonedasIgualesError);
  });

  it('rechaza un monto inválido', () => {
    expect(() => crear({ monto: 0 })).toThrow(MontoInvalidoError);
  });

  it('rechaza una operación cuyo resultado redondea a cero', () => {
    expect(() => crear({ monedaOrigen: 'PEN', monedaDestino: 'USD', monto: 0.01 })).toThrow(
      ResultadoCeroError,
    );
  });
});
