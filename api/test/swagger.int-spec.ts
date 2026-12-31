import request from 'supertest';
import { AppPrueba, crearAppPrueba } from './crear-app-prueba';

interface Operacion {
  security?: object[];
  responses: Record<string, object>;
}

describe('Documentación de la API', () => {
  let prueba: AppPrueba;
  let rutas: Record<string, Record<string, Operacion>>;

  beforeAll(async () => {
    prueba = await crearAppPrueba();
    const { body } = await request(prueba.app.getHttpServer()).get('/docs-json');
    rutas = body.paths;
  });

  afterAll(() => prueba.cerrar());

  it('publica la página de Swagger', async () => {
    const respuesta = await request(prueba.app.getHttpServer()).get('/docs');
    expect(respuesta.status).toBe(200);
    expect(respuesta.text).toContain('swagger-ui');
  });

  it.each([
    ['post', '/v1/auth/register', ['201', '400', '409']],
    ['post', '/v1/auth/login', ['200', '400', '401', '429']],
    ['get', '/v1/exchange-rate', ['200', '401', '503']],
    ['post', '/v1/transactions', ['201', '400', '401', '422', '503']],
    ['get', '/v1/transactions/history', ['200', '400', '401', '404']],
  ])('documenta %s %s con todas sus respuestas', (metodo, ruta, estados) => {
    expect(Object.keys(rutas[ruta][metodo].responses).sort()).toEqual(estados);
  });

  it('indica que solo los endpoints de negocio requieren token', () => {
    expect(rutas['/v1/exchange-rate'].get.security).toEqual([{ bearer: [] }]);
    expect(rutas['/v1/transactions'].post.security).toEqual([{ bearer: [] }]);
    expect(rutas['/v1/transactions/history'].get.security).toEqual([{ bearer: [] }]);
    expect(rutas['/v1/auth/login'].post.security).toBeUndefined();
  });
});
