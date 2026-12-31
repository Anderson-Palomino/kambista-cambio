import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AsegurarAdmin } from '../src/auth/application/asegurar-admin';
import { crearTipoCambio } from '../src/tipo-cambio/application/dobles-prueba';
import type { TipoCambioRepository } from '../src/tipo-cambio/domain/tipo-cambio.repository';
import { TIPO_CAMBIO_REPOSITORY } from '../src/tipo-cambio/tipo-cambio.tokens';
import { AppPrueba, crearAppPrueba } from './crear-app-prueba';

const pedido = { monedaOrigen: 'USD', monedaDestino: 'PEN', monto: 100 };
const historico = '/v1/transactions/history';
const hoy = () => new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString().slice(0, 10);

describe('Transacciones', () => {
  let prueba: AppPrueba;
  let app: INestApplication;
  let juan: { id: string; token: string };
  let ana: { id: string; token: string };
  let admin: { id: string; token: string };

  const entrar = async (email: string) => {
    const { body } = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ email, password: 'contraseña123' });
    return { id: body.usuario.id as string, token: body.access_token as string };
  };
  const registrar = async (nombre: string) => {
    const email = `${nombre}@example.com`;
    await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send({ nombre, email, password: 'contraseña123' });
    return entrar(email);
  };
  const cambiar = (cuerpo: object, token = juan.token) =>
    request(app.getHttpServer())
      .post('/v1/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send(cuerpo);
  const consultar = (query: object, token = juan.token) =>
    request(app.getHttpServer())
      .get(historico)
      .set('Authorization', `Bearer ${token}`)
      .query(query);

  beforeAll(async () => {
    prueba = await crearAppPrueba();
    app = prueba.app;
    juan = await registrar('juan');
    ana = await registrar('ana');
    await app
      .get(AsegurarAdmin)
      .ejecutar({ nombre: 'Admin', email: 'admin@example.com', password: 'contraseña123' });
    admin = await entrar('admin@example.com');
  });

  afterAll(() => prueba.cerrar());

  it('responde 503 mientras no haya un tipo de cambio registrado', async () => {
    const respuesta = await cambiar(pedido);
    expect(respuesta.status).toBe(503);
    expect(respuesta.body.codigo).toBe('TIPO_CAMBIO_NO_DISPONIBLE');
  });

  it('exige un token en ambos endpoints', async () => {
    const servidor = app.getHttpServer();
    expect((await request(servidor).post('/v1/transactions').send(pedido)).status).toBe(401);
    expect((await request(servidor).get(historico)).status).toBe(401);
  });

  describe('con un tipo de cambio registrado', () => {
    let primera: { id: string };
    let segunda: { id: string };

    beforeAll(async () => {
      await app
        .get<TipoCambioRepository>(TIPO_CAMBIO_REPOSITORY)
        .guardar(crearTipoCambio('3.733', '3.739', new Date()));
      primera = (await cambiar(pedido)).body;
      segunda = (await cambiar({ ...pedido, monedaOrigen: 'PEN', monedaDestino: 'USD' })).body;
      await cambiar(pedido, ana.token);
    });

    it('responde 201 con el formato exacto del enunciado', async () => {
      const respuesta = await cambiar({ ...pedido, monto: 50.5 }, admin.token);
      expect(respuesta.status).toBe(201);
      expect(respuesta.body).toEqual({
        id: expect.stringMatching(/^[a-f0-9]{24}$/),
        monedaOrigen: 'USD',
        monedaDestino: 'PEN',
        monto: 50.5,
        montoCambiado: 188.52,
        tipoCambio: 3.733,
        fecha: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
      });
    });

    it('divide entre la venta de PEN a USD e informa ese valor', async () => {
      const respuesta = await cambiar(
        { monedaOrigen: 'PEN', monedaDestino: 'USD', monto: 100 },
        admin.token,
      );
      expect(respuesta.body).toMatchObject({ montoCambiado: 26.75, tipoCambio: 3.739 });
    });

    it.each([
      ['monedas iguales', { monedaDestino: 'USD' }, 422, 'MONEDAS_IGUALES'],
      ['monto en cero', { monto: 0 }, 422, 'MONTO_INVALIDO'],
      ['tres decimales', { monto: 1.234 }, 422, 'MONTO_INVALIDO'],
      ['más de 9,999,999.99', { monto: 10000000 }, 422, 'MONTO_INVALIDO'],
      ['una moneda no admitida', { monedaDestino: 'EUR' }, 400, 'DATOS_INVALIDOS'],
      ['un monto como texto', { monto: '100' }, 400, 'DATOS_INVALIDOS'],
      ['un monto ausente', { monto: undefined }, 400, 'DATOS_INVALIDOS'],
    ])('rechaza %s', async (_caso, cambio, estado, codigo) => {
      const respuesta = await cambiar({ ...pedido, ...cambio });
      expect(respuesta.status).toBe(estado);
      expect(respuesta.body.codigo).toBe(codigo);
    });

    it('lista el historial propio del más reciente al más antiguo', async () => {
      const respuesta = await consultar({ startDate: hoy(), endDate: hoy() });
      expect(respuesta.status).toBe(200);
      expect(respuesta.body).toEqual([segunda, primera]);
    });

    it('entrega el historial por páginas e informa el total', async () => {
      const rango = { startDate: hoy(), endDate: hoy() };
      const pagina = await consultar({ ...rango, page: 2, limit: 1 });
      expect(pagina.body).toEqual([primera]);
      expect(pagina.headers['x-total-count']).toBe('2');

      const completo = await consultar(rango);
      expect(completo.body).toHaveLength(2);
      expect(completo.headers['x-total-count']).toBe('2');

      const fuera = await consultar({ ...rango, page: 3, limit: 1 });
      expect(fuera.status).toBe(200);
      expect(fuera.body).toEqual([]);
    });

    it('nunca muestra a un user las operaciones de otro', async () => {
      const respuesta = await consultar({ startDate: hoy(), endDate: hoy(), userId: ana.id });
      expect(respuesta.body.map((s: { id: string }) => s.id)).toEqual([segunda.id, primera.id]);
    });

    it('permite a un admin ver las de otro usuario', async () => {
      const rango = { startDate: hoy(), endDate: hoy(), userId: juan.id };
      const respuesta = await consultar(rango, admin.token);
      expect(respuesta.body.map((s: { id: string }) => s.id)).toEqual([segunda.id, primera.id]);
    });

    it.each(['no-es-un-id', 'aaaaaaaaaaaaaaaaaaaaaaaa'])(
      'responde 404 al admin si el usuario %s no existe',
      async (userId) => {
        const rango = { startDate: hoy(), endDate: hoy(), userId };
        const respuesta = await consultar(rango, admin.token);
        expect(respuesta.status).toBe(404);
        expect(respuesta.body.codigo).toBe('USUARIO_NO_ENCONTRADO');
      },
    );

    it('devuelve una lista vacía si no hay operaciones en el rango', async () => {
      const respuesta = await consultar({ startDate: '2020-01-01', endDate: '2020-01-31' });
      expect(respuesta.status).toBe(200);
      expect(respuesta.body).toEqual([]);
    });
  });

  it.each([
    ['falta startDate', { endDate: '2026-12-30' }],
    ['falta endDate', { startDate: '2026-12-30' }],
    ['una fecha no existe', { startDate: '2026-02-30', endDate: '2026-12-30' }],
    ['el rango está invertido', { startDate: '2026-12-31', endDate: '2026-12-30' }],
    ['limit supera 100', { startDate: '2026-12-30', endDate: '2026-12-30', limit: 101 }],
    ['limit es cero', { startDate: '2026-12-30', endDate: '2026-12-30', limit: 0 }],
    ['page es cero', { startDate: '2026-12-30', endDate: '2026-12-30', page: 0 }],
    ['page no es entero', { startDate: '2026-12-30', endDate: '2026-12-30', page: 1.5 }],
    ['page es desmedido', { startDate: '2026-12-30', endDate: '2026-12-30', page: 1e18 }],
    [
      'una fecha llega repetida',
      { startDate: ['2026-12-30', '2026-12-31'], endDate: '2026-12-31' },
    ],
  ])('responde 400 si %s', async (_caso, query) => {
    expect((await consultar(query)).status).toBe(400);
  });
});
