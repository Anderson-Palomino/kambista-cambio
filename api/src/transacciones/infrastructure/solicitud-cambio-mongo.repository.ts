import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Dinero } from '../../shared/domain/dinero';
import { aDecimal128, desdeDecimal128 } from '../../shared/infrastructure/decimal128';
import { SolicitudCambio } from '../domain/solicitud-cambio';
import type {
  FiltroSolicitudes,
  Pagina,
  SolicitudCambioRepository,
} from '../domain/solicitud-cambio.repository';
import { SolicitudCambioDocumento, SolicitudCambioModelo } from './solicitud-cambio.schema';

@Injectable()
export class SolicitudCambioMongoRepository implements SolicitudCambioRepository {
  constructor(
    @InjectModel(SolicitudCambioModelo.name)
    private readonly modelo: Model<SolicitudCambioModelo>,
  ) {}

  siguienteId(): string {
    return new Types.ObjectId().toHexString();
  }

  async guardar(solicitud: SolicitudCambio): Promise<void> {
    await this.modelo.create({
      _id: new Types.ObjectId(solicitud.id),
      usuarioId: new Types.ObjectId(solicitud.usuarioId),
      monedaOrigen: solicitud.monedaOrigen,
      monedaDestino: solicitud.monedaDestino,
      monto: aDecimal128(solicitud.monto.valor),
      montoCambiado: aDecimal128(solicitud.montoCambiado.valor),
      tipoCambio: aDecimal128(solicitud.tipoCambio),
      fecha: solicitud.fecha,
    });
  }

  async buscar(filtro: FiltroSolicitudes, pagina?: Pagina): Promise<SolicitudCambio[]> {
    const consulta = this.modelo.find(aFiltroMongo(filtro)).sort({ fecha: -1, _id: -1 });
    if (pagina) consulta.skip((pagina.numero - 1) * pagina.tamano).limit(pagina.tamano);
    return (await consulta).map(aDominio);
  }

  contar(filtro: FiltroSolicitudes): Promise<number> {
    return this.modelo.countDocuments(aFiltroMongo(filtro)).exec();
  }
}

function aFiltroMongo({ usuarioId, desde, hasta }: FiltroSolicitudes) {
  return { usuarioId: new Types.ObjectId(usuarioId), fecha: { $gte: desde, $lt: hasta } };
}

function aDominio(documento: SolicitudCambioDocumento): SolicitudCambio {
  return SolicitudCambio.reconstruir({
    id: documento.id,
    usuarioId: documento.usuarioId.toHexString(),
    monedaOrigen: documento.monedaOrigen,
    monedaDestino: documento.monedaDestino,
    monto: Dinero.redondear(desdeDecimal128(documento.monto)),
    montoCambiado: Dinero.redondear(desdeDecimal128(documento.montoCambiado)),
    tipoCambio: desdeDecimal128(documento.tipoCambio),
    fecha: documento.fecha,
  });
}
