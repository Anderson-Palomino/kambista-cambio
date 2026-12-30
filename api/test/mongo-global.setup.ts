import { MongoMemoryServer } from 'mongodb-memory-server';

declare global {
  var __MONGO_PRUEBAS__: MongoMemoryServer | undefined;
}

/**
 * Un solo MongoDB para todas las suites. Va aquí y no en un beforeAll porque la primera
 * ejecución descarga el binario, y eso puede superar el límite de tiempo de una prueba.
 */
export default async function iniciarMongo(): Promise<void> {
  globalThis.__MONGO_PRUEBAS__ = await MongoMemoryServer.create();
  process.env.MONGO_PRUEBAS_URI = globalThis.__MONGO_PRUEBAS__.getUri();
}
