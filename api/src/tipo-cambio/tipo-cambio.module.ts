import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import { ActualizarTipoCambio } from './application/actualizar-tipo-cambio';
import type { ProveedorTipoCambio } from './application/proveedor-tipo-cambio';
import type { TipoCambioRepository } from './domain/tipo-cambio.repository';
import { ProveedorSunat } from './infrastructure/proveedor-sunat';
import { TipoCambioCacheRepository } from './infrastructure/tipo-cambio-cache.repository';
import { TipoCambioMongoRepository } from './infrastructure/tipo-cambio-mongo.repository';
import { TipoCambioJob } from './infrastructure/tipo-cambio.job';
import { TipoCambioModelo, TipoCambioSchema } from './infrastructure/tipo-cambio.schema';
import {
  PROVEEDOR_TIPO_CAMBIO,
  TIPO_CAMBIO_MONGO,
  TIPO_CAMBIO_REPOSITORY,
} from './tipo-cambio.tokens';

@Module({
  imports: [MongooseModule.forFeature([{ name: TipoCambioModelo.name, schema: TipoCambioSchema }])],
  providers: [
    { provide: TIPO_CAMBIO_MONGO, useClass: TipoCambioMongoRepository },
    {
      provide: TIPO_CAMBIO_REPOSITORY,
      inject: [TIPO_CAMBIO_MONGO],
      useFactory: (mongo: TipoCambioRepository) =>
        new TipoCambioCacheRepository(mongo, new RelojSistema()),
    },
    {
      provide: PROVEEDOR_TIPO_CAMBIO,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new ProveedorSunat(config.getOrThrow<string>('TIPO_CAMBIO_URL')),
    },
    {
      provide: ActualizarTipoCambio,
      inject: [PROVEEDOR_TIPO_CAMBIO, TIPO_CAMBIO_REPOSITORY],
      useFactory: (proveedor: ProveedorTipoCambio, tiposCambio: TipoCambioRepository) =>
        new ActualizarTipoCambio(proveedor, tiposCambio, new RelojSistema()),
    },
    {
      provide: TipoCambioJob,
      inject: [ActualizarTipoCambio, ConfigService],
      useFactory: (actualizar: ActualizarTipoCambio, config: ConfigService) =>
        new TipoCambioJob(actualizar, config.getOrThrow<boolean>('TIPO_CAMBIO_JOB_HABILITADO')),
    },
  ],
  exports: [TIPO_CAMBIO_REPOSITORY],
})
export class TipoCambioModule {}
