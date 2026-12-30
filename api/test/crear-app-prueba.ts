import type { INestApplication } from '@nestjs/common';
import { Test, TestingModuleBuilder } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';

export interface AppPrueba {
  app: INestApplication;
  cerrar(): Promise<void>;
}

export const JWT_SECRET_PRUEBA = 'secreto-de-prueba-con-mas-de-32-caracteres';

/** Prepara el entorno y levanta un MongoDB en memoria, aislado por archivo de prueba. */
export async function iniciarMongoPrueba(): Promise<MongoMemoryServer> {
  const mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('prueba');
  process.env.JWT_SECRET = JWT_SECRET_PRUEBA;
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.CORS_ORIGINS = 'http://localhost:5173';
  process.env.TIPO_CAMBIO_JOB_HABILITADO = 'false';
  return mongo;
}

/** Levanta la API completa. El job queda apagado: ninguna prueba llama a SUNAT. */
export async function crearAppPrueba(
  ajustar: (modulo: TestingModuleBuilder) => TestingModuleBuilder = (modulo) => modulo,
): Promise<AppPrueba> {
  const mongo = await iniciarMongoPrueba();
  // Se importan después de definir el entorno, porque ConfigModule lo lee al cargarse.
  const { AppModule } = await import('../src/app.module');
  const { configurarApp } = await import('../src/configurar-app');

  const modulo = await ajustar(Test.createTestingModule({ imports: [AppModule] })).compile();
  const app = modulo.createNestApplication();
  configurarApp(app);
  await app.init();

  return {
    app,
    async cerrar() {
      await app.close();
      await mongo.stop();
    },
  };
}
