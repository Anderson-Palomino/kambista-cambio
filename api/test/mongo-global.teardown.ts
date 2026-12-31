export default async function detenerMongo(): Promise<void> {
  await globalThis.__MONGO_PRUEBAS__?.stop();
}
