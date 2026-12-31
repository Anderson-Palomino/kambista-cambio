import Decimal from 'decimal.js';
import request from 'supertest';
import { ActualizarTipoCambio } from '../src/tipo-cambio/application/actualizar-tipo-cambio';
import type { ProveedorTipoCambio } from '../src/tipo-cambio/application/proveedor-tipo-cambio';
import { PROVEEDOR_TIPO_CAMBIO } from '../src/tipo-cambio/tipo-cambio.tokens';
import { AppPrueba, crearAppPrueba } from './crear-app-prueba';

const proveedorFalso: ProveedorTipoCambio = {
  consultar: async () => ({
    compra: new Decimal('3.733'),
    venta: new Decimal('3.739'),
    origen: 'SUNAT',
    fecha: '2024-01-18',
  }),
};

describe('Flujo completo', () => {
  let prueba: AppPrueba;

  beforeAll(async () => {
    prueba = await crearAppPrueba((modulo) =>
      modulo.overrideProvider(PROVEEDOR_TIPO_CAMBIO).useValue(proveedorFalso),
    );
  });

  afterAll(() => prueba.cerrar());

  it('registro → login → transacción → historial', async () => {
    const servidor = prueba.app.getHttpServer();
    const cuenta = { nombre: 'Juan Pérez', email: 'juan@example.com', password: 'contraseña123' };
    await prueba.app.get(ActualizarTipoCambio).ejecutar();

    const registro = await request(servidor).post('/v1/auth/register').send(cuenta);
    expect(registro.status).toBe(201);

    const login = await request(servidor)
      .post('/v1/auth/login')
      .send({ email: cuenta.email, password: cuenta.password });
    expect(login.status).toBe(200);
    const autorizacion = `Bearer ${login.body.access_token}`;

    const cambio = await request(servidor)
      .post('/v1/transactions')
      .set('Authorization', autorizacion)
      .send({ monedaOrigen: 'USD', monedaDestino: 'PEN', monto: 100 });
    expect(cambio.status).toBe(201);
    expect(cambio.body).toMatchObject({ montoCambiado: 373.3, tipoCambio: 3.733 });

    const dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(
      new Date(cambio.body.fecha),
    );
    const historial = await request(servidor)
      .get('/v1/transactions/history')
      .set('Authorization', autorizacion)
      .query({ startDate: dia, endDate: dia });
    expect(historial.status).toBe(200);
    expect(historial.body).toEqual([cambio.body]);
  });
});
