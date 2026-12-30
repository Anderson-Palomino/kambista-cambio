import { EmailYaRegistradoError } from '../domain/errores';
import { aUsuarioPublico, normalizarEmail, UsuarioPublico } from '../domain/usuario';
import type { UsuarioRepository } from '../domain/usuario.repository';
import type { PasswordHasher } from './puertos';

export interface DatosRegistro {
  nombre: string;
  email: string;
  password: string;
}

export class RegistrarUsuario {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async ejecutar(datos: DatosRegistro): Promise<UsuarioPublico> {
    const email = normalizarEmail(datos.email);
    if (await this.usuarios.buscarPorEmail(email)) throw new EmailYaRegistradoError();

    const usuario = await this.usuarios.crear({
      nombre: datos.nombre.trim(),
      email,
      passwordHash: await this.hasher.hash(datos.password),
      rol: 'user',
    });
    return aUsuarioPublico(usuario);
  }
}
