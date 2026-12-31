import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';

@Schema({ collection: 'tipos_cambio', versionKey: false })
export class TipoCambioModelo {
  @Prop({ type: MongooseSchema.Types.Decimal128, required: true })
  compra!: Types.Decimal128;

  @Prop({ type: MongooseSchema.Types.Decimal128, required: true })
  venta!: Types.Decimal128;

  @Prop({ type: String, required: true })
  origen!: string;

  @Prop({ type: String, required: true })
  fecha!: string;

  @Prop({ type: Date, required: true, index: -1 })
  obtenidoEn!: Date;
}

export const TipoCambioSchema = SchemaFactory.createForClass(TipoCambioModelo);
