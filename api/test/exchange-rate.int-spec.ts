import request from 'supertest';
import { crearTipoCambio } from '../src/tipo-cambio/application/dobles-prueba';
import type { TipoCambioRepository } from '../src/tipo-cambio/domain/tipo-cambio.repository';
import { TIPO_CAMBIO_REPOSITORY } from '../src/tipo-cambio/tipo-cambio.tokens';
import { AppPrueba, crearAppPrueba } from './crear-app-prueba';

describe('GET /v1/exchange-rate', () => {
  let prueba: AppPrueba;
  let token: string;

  beforeAll(async () => {
    prueba = await crearAppPrueba();
    const servidor = prueba.app.getHttpServer();
    const cuenta = { nombre: 'Juan', email: 'juan@example.com', password: 'contraseña123' };
    await request(servidor).post('/v1/auth/register').send(cuenta);
    const { body } = await request(servidor).post('/v1/auth/login').send(cuenta);
    token = body.access_token;
  });

  afterAll(() => prueba.cerrar());

  const consultar = () =>
    request(prueba.app.getHttpServer())
      .get('/v1/exchange-rate')
      .set('Authorization', `Bearer ${token}`);

  it('exige un token', async () => {
    const respuesta = await request(prueba.app.getHttpServer()).get('/v1/exchange-rate');
    expect(respuesta.status).toBe(401);
  });

  it('responde 503 sin tipo de cambio y 200 cuando ya existe', async () => {
    expect((await consultar()).status).toBe(503);
    await prueba.app
      .get<TipoCambioRepository>(TIPO_CAMBIO_REPOSITORY)
      .guardar(crearTipoCambio('3.5', '3.506'));
    const respuesta = await consultar();
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ compra: 3.5, venta: 3.506, fecha: '2026-12-30' });
  });
});
