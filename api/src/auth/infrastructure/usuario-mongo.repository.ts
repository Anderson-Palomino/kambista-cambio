import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { EmailYaRegistradoError } from '../domain/errores';
import type { NuevoUsuario, Rol, Usuario } from '../domain/usuario';
import type { UsuarioRepository } from '../domain/usuario.repository';
import { UsuarioDocumento, UsuarioModelo } from './usuario.schema';

const CODIGO_DUPLICADO = 11000;

@Injectable()
export class UsuarioMongoRepository implements UsuarioRepository, OnModuleInit {
  constructor(@InjectModel(UsuarioModelo.name) private readonly modelo: Model<UsuarioModelo>) {}

  /** Espera el índice único de email antes de aceptar registros. */
  async onModuleInit(): Promise<void> {
    await this.modelo.init();
  }

  async buscarPorEmail(email: string): Promise<Usuario | null> {
    const documento = await this.modelo.findOne({ email });
    return documento && aDominio(documento);
  }

  async buscarPorId(id: string): Promise<Usuario | null> {
    if (!isValidObjectId(id)) return null;
    const documento = await this.modelo.findById(id);
    return documento && aDominio(documento);
  }

  async crear(datos: NuevoUsuario): Promise<Usuario> {
    try {
      return aDominio(await this.modelo.create(datos));
    } catch (error) {
      // El índice único resuelve la carrera entre dos registros simultáneos.
      if ((error as { code?: number }).code === CODIGO_DUPLICADO)
        throw new EmailYaRegistradoError();
      throw error;
    }
  }

  async asignarRol(id: string, rol: Rol): Promise<void> {
    await this.modelo.updateOne({ _id: id }, { rol });
  }
}

function aDominio(documento: UsuarioDocumento): Usuario {
  return {
    id: documento.id,
    nombre: documento.nombre,
    email: documento.email,
    passwordHash: documento.passwordHash,
    rol: documento.rol,
  };
}
