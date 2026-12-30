import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { MONEDAS, type Moneda } from '../../shared/domain/moneda';

@Schema({ collection: 'solicitudes_cambio', versionKey: false })
export class SolicitudCambioModelo {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  usuarioId!: Types.ObjectId;

  @Prop({ type: String, required: true, enum: MONEDAS })
  monedaOrigen!: Moneda;

  @Prop({ type: String, required: true, enum: MONEDAS })
  monedaDestino!: Moneda;

  @Prop({ type: MongooseSchema.Types.Decimal128, required: true })
  monto!: Types.Decimal128;

  @Prop({ type: MongooseSchema.Types.Decimal128, required: true })
  montoCambiado!: Types.Decimal128;

  @Prop({ type: MongooseSchema.Types.Decimal128, required: true })
  tipoCambio!: Types.Decimal128;

  @Prop({ type: Date, required: true })
  fecha!: Date;
}

export type SolicitudCambioDocumento = HydratedDocument<SolicitudCambioModelo>;

export const SolicitudCambioSchema = SchemaFactory.createForClass(SolicitudCambioModelo);

// Cubre la consulta del historial: un usuario, un rango y del más reciente al más antiguo.
SolicitudCambioSchema.index({ usuarioId: 1, fecha: -1 });
