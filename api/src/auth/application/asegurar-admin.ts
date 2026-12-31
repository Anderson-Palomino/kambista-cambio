import { normalizarEmail } from '../domain/usuario';
import type { UsuarioRepository } from '../domain/usuario.repository';
import type { PasswordHasher } from './puertos';
import type { DatosRegistro } from './registrar-usuario';

export type ResultadoAdmin = 'creado' | 'promovido' | 'sin_cambios';

/** Lo usa el seed. Ningún endpoint puede asignar el rol admin. */
export class AsegurarAdmin {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async ejecutar(datos: DatosRegistro): Promise<ResultadoAdmin> {
    const email = normalizarEmail(datos.email);
    const existente = await this.usuarios.buscarPorEmail(email);

    if (!existente) {
      await this.usuarios.crear({
        nombre: datos.nombre.trim(),
        email,
        passwordHash: await this.hasher.hash(datos.password),
        rol: 'admin',
      });
      return 'creado';
    }
    if (existente.rol === 'admin') return 'sin_cambios';

    await this.usuarios.asignarRol(existente.id, 'admin');
    return 'promovido';
  }
}
