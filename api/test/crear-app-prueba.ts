import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test, TestingModuleBuilder } from '@nestjs/testing';

export interface AppPrueba {
  app: INestApplication;
  cerrar(): Promise<void>;
}

export const JWT_SECRET_PRUEBA = 'secreto-de-prueba-con-mas-de-32-caracteres';

/** Define el entorno con una base propia, para aislar cada archivo de prueba. */
export function prepararEntornoPrueba(): void {
  const uri = new URL(process.env.MONGO_PRUEBAS_URI!);
  uri.pathname = `/prueba-${randomUUID()}`;
  process.env.MONGODB_URI = uri.toString();
  process.env.JWT_SECRET = JWT_SECRET_PRUEBA;
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.CORS_ORIGINS = 'http://localhost:5173';
  process.env.TIPO_CAMBIO_JOB_HABILITADO = 'false';
}

/** Levanta la API completa. El job queda apagado: ninguna prueba llama a SUNAT. */
export async function crearAppPrueba(
  ajustar: (modulo: TestingModuleBuilder) => TestingModuleBuilder = (modulo) => modulo,
): Promise<AppPrueba> {
  prepararEntornoPrueba();
  // Se importan después de definir el entorno, porque ConfigModule lo lee al cargarse.
  const { AppModule } = await import('../src/app.module');
  const { configurarApp } = await import('../src/configurar-app');

  const modulo = await ajustar(Test.createTestingModule({ imports: [AppModule] })).compile();
  const app = modulo.createNestApplication();
  configurarApp(app);
  await app.init();

  return {
    app,
    cerrar: () => app.close(),
  };
}
