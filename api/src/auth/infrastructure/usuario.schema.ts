import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';
import type { Rol } from '../domain/usuario';

@Schema({ collection: 'usuarios', timestamps: { createdAt: 'creadoEn', updatedAt: false } })
export class UsuarioModelo {
  @Prop({ type: String, required: true })
  nombre!: string;

  @Prop({ type: String, required: true, unique: true })
  email!: string;

  @Prop({ type: String, required: true })
  passwordHash!: string;

  @Prop({ type: String, required: true, enum: ['user', 'admin'], default: 'user' })
  rol!: Rol;
}

export type UsuarioDocumento = HydratedDocument<UsuarioModelo>;

export const UsuarioSchema = SchemaFactory.createForClass(UsuarioModelo);
