import { Body, Controller, INestApplication, Post } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { IsString } from 'class-validator';
import request from 'supertest';
import { configurarApp } from '../src/configurar-app';

class EcoDto {
  @IsString({ message: 'El texto es obligatorio' })
  texto!: string;
}

@Controller('eco')
class EcoController {
  @Post()
  eco(@Body() dto: EcoDto) {
    return dto;
  }
}

describe('Configuración HTTP', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          ignoreEnvFile: true,
          load: [() => ({ CORS_ORIGINS: ['http://permitido.com'] })],
        }),
      ],
      controllers: [EcoController],
    }).compile();
    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  it('publica las rutas bajo /v1 y descarta los campos no declarados', async () => {
    const respuesta = await request(app.getHttpServer())
      .post('/v1/eco')
      .send({ texto: 'hola', extra: true });
    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toEqual({ texto: 'hola' });
  });

  it('autoriza por CORS solo a los orígenes configurados', async () => {
    const servidor = app.getHttpServer();
    const permitido = await request(servidor).post('/v1/eco').set('Origin', 'http://permitido.com');
    const ajeno = await request(servidor).post('/v1/eco').set('Origin', 'http://ajeno.com');
    expect(permitido.headers['access-control-allow-origin']).toBe('http://permitido.com');
    expect(ajeno.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('permite que el navegador lea Retry-After y X-Total-Count', async () => {
    const respuesta = await request(app.getHttpServer())
      .post('/v1/eco')
      .set('Origin', 'http://permitido.com');
    expect(respuesta.headers['access-control-expose-headers']).toBe('Retry-After,X-Total-Count');
  });

  it('responde 400 con el formato común ante un JSON mal formado', async () => {
    const respuesta = await request(app.getHttpServer())
      .post('/v1/eco')
      .set('Content-Type', 'application/json')
      .send('{"texto":');
    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      codigo: 'DATOS_INVALIDOS',
      mensaje: 'Revisa los datos enviados',
    });
  });
});
