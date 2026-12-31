import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { aDecimal128, desdeDecimal128 } from '../../shared/infrastructure/decimal128';
import { TipoCambio } from '../domain/tipo-cambio';
import type { TipoCambioRepository } from '../domain/tipo-cambio.repository';
import { TipoCambioModelo } from './tipo-cambio.schema';

@Injectable()
export class TipoCambioMongoRepository implements TipoCambioRepository {
  constructor(
    @InjectModel(TipoCambioModelo.name) private readonly modelo: Model<TipoCambioModelo>,
  ) {}

  async guardar(tipoCambio: TipoCambio): Promise<void> {
    await this.modelo.create({
      compra: aDecimal128(tipoCambio.compra),
      venta: aDecimal128(tipoCambio.venta),
      origen: tipoCambio.origen,
      fecha: tipoCambio.fecha,
      obtenidoEn: tipoCambio.obtenidoEn,
    });
  }

  async obtenerUltimo(): Promise<TipoCambio | null> {
    const documento = await this.modelo.findOne().sort({ obtenidoEn: -1 });
    if (!documento) return null;
    return TipoCambio.crear({
      compra: desdeDecimal128(documento.compra),
      venta: desdeDecimal128(documento.venta),
      origen: documento.origen,
      fecha: documento.fecha,
      obtenidoEn: documento.obtenidoEn,
    });
  }
}
