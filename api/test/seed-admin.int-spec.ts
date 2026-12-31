import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getConnectionToken } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import request from 'supertest';
import { ejecutarSeedAdmin } from '../src/seed/seed-admin';
import { AppPrueba, crearAppPrueba } from './crear-app-prueba';

const admin = {
  ADMIN_NOMBRE: 'Admin',
  ADMIN_EMAIL: 'jefa@example.com',
  ADMIN_PASSWORD: 'clave-admin',
};

describe('npm run seed:admin', () => {
  let prueba: AppPrueba;
  let app: INestApplication;

  beforeAll(async () => {
    prueba = await crearAppPrueba();
    app = prueba.app;
  });

  afterAll(() => prueba.cerrar());

  const configurar = (valores: Record<string, string | undefined>) =>
    jest
      .spyOn(app.get(ConfigService), 'get')
      .mockImplementation((nombre: string) => valores[nombre]);

  afterEach(() => jest.restoreAllMocks());

  it('crea un solo administrador, que puede iniciar sesión, aunque se ejecute dos veces', async () => {
    const espia = configurar(admin);
    const primera = await ejecutarSeedAdmin(app);
    const segunda = await ejecutarSeedAdmin(app);
    espia.mockRestore();

    expect(primera).toContain('creado');
    expect(segunda).toContain('ya era administrador');
    expect(primera + segunda).not.toContain(admin.ADMIN_PASSWORD);

    const conexion = app.get<Connection>(getConnectionToken());
    expect(await conexion.collection('usuarios').countDocuments({ rol: 'admin' })).toBe(1);

    const login = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ email: admin.ADMIN_EMAIL, password: admin.ADMIN_PASSWORD });
    expect(login.body.usuario.rol).toBe('admin');
  });

  it('avisa que un usuario promovido conserva su contraseña', async () => {
    const cuenta = { nombre: 'Ana', email: 'ana@example.com', password: 'clave-de-ana' };
    await request(app.getHttpServer()).post('/v1/auth/register').send(cuenta);
    configurar({ ...admin, ADMIN_EMAIL: cuenta.email });
    expect(await ejecutarSeedAdmin(app)).toContain('conserva su contraseña');
  });

  it('nombra la variable que falta', async () => {
    configurar({ ...admin, ADMIN_PASSWORD: undefined });
    await expect(ejecutarSeedAdmin(app)).rejects.toThrow('ADMIN_PASSWORD');
  });

  it('aplica las mismas reglas de contraseña que el registro', async () => {
    configurar({ ...admin, ADMIN_PASSWORD: 'corta' });
    await expect(ejecutarSeedAdmin(app)).rejects.toThrow('al menos 8 caracteres');
  });
});
