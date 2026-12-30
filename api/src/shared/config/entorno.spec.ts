import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validarEntorno } from './entorno';

const base = {
  MONGODB_URI: 'mongodb://localhost:27017/prueba',
  JWT_SECRET: 'x'.repeat(32),
};

describe('validarEntorno', () => {
  it('completa los valores por defecto', () => {
    expect(validarEntorno(base)).toMatchObject({
      PORT: 3000,
      JWT_EXPIRES_IN: '1h',
      CORS_ORIGINS: ['http://localhost:5173'],
      TIPO_CAMBIO_JOB_HABILITADO: true,
    });
  });

  it('falla si falta MONGODB_URI', () => {
    expect(() => validarEntorno({ ...base, MONGODB_URI: undefined })).toThrow('MONGODB_URI');
  });

  it('falla si JWT_SECRET tiene menos de 32 caracteres', () => {
    expect(() => validarEntorno({ ...base, JWT_SECRET: 'corto' })).toThrow('JWT_SECRET');
  });

  it('separa los orígenes de CORS por comas y quita espacios y barra final', () => {
    const entorno = validarEntorno({ ...base, CORS_ORIGINS: 'http://a.com, http://b.com/' });
    expect(entorno.CORS_ORIGINS).toEqual(['http://a.com', 'http://b.com']);
  });

  it.each([
    ['CORS_ORIGINS', '*'],
    ['CORS_ORIGINS', 'localhost:5173'],
    ['TIPO_CAMBIO_URL', 'api.apis.net.pe/v1'],
    ['TIPO_CAMBIO_URL', 'localhost:4000'],
    ['JWT_EXPIRES_IN', '3600'],
    ['JWT_EXPIRES_IN', 'abc'],
    ['JWT_EXPIRES_IN', '0h'],
  ])('rechaza %s=%s y nombra la variable', (nombre, valor) => {
    expect(() => validarEntorno({ ...base, [nombre]: valor })).toThrow(nombre);
  });

  it('rechaza un puerto inválido', () => {
    expect(() => validarEntorno({ ...base, PORT: 'abc' })).toThrow('PORT');
  });

  it('permite deshabilitar el job', () => {
    const entorno = validarEntorno({ ...base, TIPO_CAMBIO_JOB_HABILITADO: 'false' });
    expect(entorno.TIPO_CAMBIO_JOB_HABILITADO).toBe(false);
  });

  it.each(['JWT_SECRET', 'ADMIN_PASSWORD'])(
    'rechaza en producción el %s público de .env.example',
    (nombre) => {
      const ejemplo = readFileSync(join(__dirname, '../../../.env.example'), 'utf8');
      const valor = new RegExp(`^${nombre}=(.+)$`, 'm').exec(ejemplo)![1].trim();
      const entorno = { ...base, [nombre]: valor };
      expect(() => validarEntorno(entorno)).not.toThrow();
      expect(() => validarEntorno({ ...entorno, NODE_ENV: 'production' })).toThrow(nombre);
    },
  );
});
