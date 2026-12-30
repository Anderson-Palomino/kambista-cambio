import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { USUARIO_REPOSITORY } from '../auth/auth.tokens';
import { RelojSistema } from '../shared/infrastructure/reloj-sistema';
import type { TipoCambioRepository } from '../tipo-cambio/domain/tipo-cambio.repository';
import { TipoCambioModule } from '../tipo-cambio/tipo-cambio.module';
import { TIPO_CAMBIO_REPOSITORY } from '../tipo-cambio/tipo-cambio.tokens';
import { ConsultarHistorial } from './application/consultar-historial';
import { CrearSolicitudCambio } from './application/crear-solicitud-cambio';
import type { SolicitudCambioRepository } from './domain/solicitud-cambio.repository';
import { SolicitudCambioMongoRepository } from './infrastructure/solicitud-cambio-mongo.repository';
import {
  SolicitudCambioModelo,
  SolicitudCambioSchema,
} from './infrastructure/solicitud-cambio.schema';
import { TransaccionesController } from './interfaces/transacciones.controller';

const SOLICITUD_CAMBIO_REPOSITORY = Symbol('SolicitudCambioRepository');

@Module({
  imports: [
    AuthModule,
    TipoCambioModule,
    MongooseModule.forFeature([
      { name: SolicitudCambioModelo.name, schema: SolicitudCambioSchema },
    ]),
  ],
  controllers: [TransaccionesController],
  providers: [
    { provide: SOLICITUD_CAMBIO_REPOSITORY, useClass: SolicitudCambioMongoRepository },
    {
      provide: CrearSolicitudCambio,
      inject: [SOLICITUD_CAMBIO_REPOSITORY, TIPO_CAMBIO_REPOSITORY],
      useFactory: (solicitudes: SolicitudCambioRepository, tiposCambio: TipoCambioRepository) =>
        new CrearSolicitudCambio(solicitudes, tiposCambio, new RelojSistema()),
    },
    {
      provide: ConsultarHistorial,
      inject: [SOLICITUD_CAMBIO_REPOSITORY, USUARIO_REPOSITORY],
      useFactory: (...puertos: ConstructorParameters<typeof ConsultarHistorial>) =>
        new ConsultarHistorial(...puertos),
    },
  ],
})
export class TransaccionesModule {}
