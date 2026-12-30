import { Logger } from '@nestjs/common';
import type { ActualizarTipoCambio } from '../application/actualizar-tipo-cambio';
import { TipoCambioJob } from './tipo-cambio.job';

describe('TipoCambioJob', () => {
  let ejecutar: jest.Mock<Promise<void>, []>;
  let job: TipoCambioJob;

  const crear = (habilitado = true) =>
    new TipoCambioJob({ ejecutar } as unknown as ActualizarTipoCambio, habilitado);

  beforeEach(() => {
    jest.useFakeTimers();
    ejecutar = jest.fn().mockResolvedValue(undefined);
    job = crear();
  });

  afterEach(() => {
    job.onModuleDestroy();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('corre al arrancar y cada 30 segundos', async () => {
    job.onApplicationBootstrap();
    expect(ejecutar).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(29_999);
    expect(ejecutar).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(30_001);
    expect(ejecutar).toHaveBeenCalledTimes(3);
  });

  it('no inicia otra consulta mientras la anterior sigue en curso', async () => {
    ejecutar.mockReturnValueOnce(new Promise(() => undefined));
    job.onApplicationBootstrap();
    await jest.advanceTimersByTimeAsync(90_000);
    expect(ejecutar).toHaveBeenCalledTimes(1);
  });

  it('registra un error y continúa en el siguiente ciclo', async () => {
    const aviso = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    ejecutar.mockRejectedValueOnce(new Error('HTTP 429'));
    job.onApplicationBootstrap();
    await jest.advanceTimersByTimeAsync(30_000);
    expect(aviso).toHaveBeenCalledWith(expect.stringContaining('HTTP 429'));
    expect(ejecutar).toHaveBeenCalledTimes(2);
  });

  it('se detiene al cerrar la aplicación y no corre si está deshabilitado', async () => {
    job.onApplicationBootstrap();
    job.onModuleDestroy();
    crear(false).onApplicationBootstrap();
    await jest.advanceTimersByTimeAsync(60_000);
    expect(ejecutar).toHaveBeenCalledTimes(1);
  });
});
