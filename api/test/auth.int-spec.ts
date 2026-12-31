import { Controller, Get, INestApplication, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import request from 'supertest';
import { JWT_SECRET_PRUEBA, prepararEntornoPrueba } from './crear-app-prueba';

const juan = { nombre: 'Juan Pérez', email: 'juan@example.com', password: 'contraseña123' };

describe('Autenticación', () => {
  let app: INestApplication;
  let conexion: Connection;

  beforeAll(async () => {
    prepararEntornoPrueba();
    const { AppModule } = await import('../src/app.module');
    const { AuthModule } = await import('../src/auth/auth.module');
    const { configurarApp } = await import('../src/configurar-app');
    const { JwtAuthGuard } = await import('../src/auth/interfaces/jwt-auth.guard');
    const { UsuarioActual } = await import('../src/auth/interfaces/usuario-actual.decorator');

    @Controller('protegida')
    @UseGuards(JwtAuthGuard)
    class ProtegidaController {
      @Get()
      ver(@UsuarioActual() usuario: unknown) {
        return usuario;
      }
    }

    const modulo = await Test.createTestingModule({
      imports: [AppModule, AuthModule],
      controllers: [ProtegidaController],
    }).compile();
    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();
    conexion = app.get<Connection>(getConnectionToken());
  });

  afterAll(() => app.close());

  beforeEach(() => conexion.collection('usuarios').deleteMany({}));

  const registrar = (cuerpo: object) =>
    request(app.getHttpServer()).post('/v1/auth/register').send(cuerpo);
  const entrar = (cuerpo: object) =>
    request(app.getHttpServer()).post('/v1/auth/login').send(cuerpo);

  describe('POST /v1/auth/register', () => {
    it('crea la cuenta con rol user aunque el cuerpo pida ser admin', async () => {
      const respuesta = await registrar({ ...juan, rol: 'admin' });
      expect(respuesta.status).toBe(201);
      expect(respuesta.body).toEqual({
        id: expect.stringMatching(/^[a-f0-9]{24}$/),
        nombre: 'Juan Pérez',
        email: 'juan@example.com',
        rol: 'user',
      });
    });

    it('guarda la contraseña con bcrypt', async () => {
      await registrar(juan);
      const guardado = await conexion.collection('usuarios').findOne({ email: juan.email });
      expect(guardado?.passwordHash).toMatch(/^\$2b\$12\$/);
      expect(JSON.stringify(guardado)).not.toContain(juan.password);
    });

    it('acepta uno solo de dos registros simultáneos con el mismo email', async () => {
      const respuestas = await Promise.all([registrar(juan), registrar(juan)]);
      expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409]);
      const rechazo = respuestas.find((r) => r.status === 409);
      expect(rechazo?.body.codigo).toBe('EMAIL_YA_REGISTRADO');
    });

    it.each([
      ['contraseña corta', { password: '1234567' }],
      ['contraseña de más de 72 bytes', { password: 'ñ'.repeat(37) }],
      ['email que no es texto', { email: { $ne: null } }],
      ['email mal formado', { email: 'juan' }],
      ['nombre en blanco', { nombre: '   ' }],
    ])('responde 400 ante %s', async (_caso, cambio) => {
      const respuesta = await registrar({ ...juan, ...cambio });
      expect(respuesta.status).toBe(400);
      expect(respuesta.body.codigo).toBe('DATOS_INVALIDOS');
      expect(respuesta.body.detalles.length).toBeGreaterThan(0);
    });
  });

  describe('POST /v1/auth/login', () => {
    it('responde 200 con el token y el usuario', async () => {
      const { body: creado } = await registrar(juan);
      const respuesta = await entrar({ email: juan.email, password: juan.password });
      expect(respuesta.status).toBe(200);
      expect(respuesta.body).toEqual({ access_token: expect.any(String), usuario: creado });
    });

    it('responde 401 si la contraseña no coincide', async () => {
      await registrar(juan);
      const respuesta = await entrar({ email: juan.email, password: 'equivocada' });
      expect(respuesta.status).toBe(401);
      expect(respuesta.body.codigo).toBe('CREDENCIALES_INVALIDAS');
    });

    it('responde 400 si el email es un objeto de consulta', async () => {
      const respuesta = await entrar({ email: { $gt: '' }, password: 'x' });
      expect(respuesta.status).toBe(400);
    });

    it('responde 429 con Retry-After en el sexto intento fallido', async () => {
      const intento = { email: 'fuerza@example.com', password: 'equivocada' };
      for (let i = 0; i < 5; i++) expect((await entrar(intento)).status).toBe(401);
      const bloqueo = await entrar(intento);
      expect(bloqueo.status).toBe(429);
      expect(bloqueo.body.codigo).toBe('DEMASIADOS_INTENTOS');
      expect(Number(bloqueo.headers['retry-after'])).toBeGreaterThan(0);
    });
  });

  describe('Unicode mal formado', () => {
    // Medio emoji: JSON lo admite, pero no es un texto que se pueda guardar.
    const roto = String.fromCharCode(0xd800);

    it.each([
      ['registro', 'email', { ...juan, email: `juan${roto}@example.com` }],
      ['registro', 'password', { ...juan, password: `contraseña${roto}` }],
      ['login', 'email', { email: `juan${roto}@example.com`, password: juan.password }],
      ['login', 'password', { email: juan.email, password: `contraseña${roto}` }],
    ])('en el %s responde 400 y nombra el campo %s', async (accion, campo, cuerpo) => {
      const respuesta = await (accion === 'login' ? entrar(cuerpo) : registrar(cuerpo));
      expect(respuesta.status).toBe(400);
      expect(respuesta.body).toEqual({
        codigo: 'DATOS_INVALIDOS',
        mensaje: 'Revisa los datos enviados',
        detalles: [`El campo ${campo} contiene caracteres no válidos`],
      });
    });

    it('acepta emojis completos', async () => {
      expect((await registrar({ ...juan, password: 'contraseña🔐' })).status).toBe(201);
    });
  });

  describe('Rutas protegidas', () => {
    const consultar = (token?: string) => {
      const peticion = request(app.getHttpServer()).get('/v1/protegida');
      return token === undefined ? peticion : peticion.set('Authorization', `Bearer ${token}`);
    };

    it('identifica al usuario de un token válido', async () => {
      const { body: creado } = await registrar(juan);
      const { body } = await entrar({ email: juan.email, password: juan.password });
      const respuesta = await consultar(body.access_token);
      expect(respuesta.status).toBe(200);
      expect(respuesta.body).toEqual({ id: creado.id, rol: 'user' });
    });

    it('rechaza una petición sin token', async () => {
      expect((await consultar()).status).toBe(401);
    });

    it('rechaza un token firmado con otro secreto', async () => {
      const token = await new JwtService().signAsync(
        { sub: 'x', rol: 'admin' },
        { secret: 'otro-secreto' },
      );
      expect((await consultar(token)).status).toBe(401);
    });

    it('rechaza un token vencido', async () => {
      const token = await new JwtService().signAsync(
        { sub: 'x', rol: 'user' },
        { secret: JWT_SECRET_PRUEBA, expiresIn: -10 },
      );
      expect((await consultar(token)).status).toBe(401);
    });
  });
});
