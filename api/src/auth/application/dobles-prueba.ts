import type { NuevoUsuario, Rol, Usuario } from '../domain/usuario';
import type { UsuarioRepository } from '../domain/usuario.repository';
import type { PasswordHasher, TokenService } from './puertos';
import type { Reloj } from '../../shared/application/reloj';

/** Implementaciones en memoria de los puertos. Solo las importan las pruebas. */
export class UsuariosEnMemoria implements UsuarioRepository {
  readonly usuarios: Usuario[] = [];

  async buscarPorEmail(email: string): Promise<Usuario | null> {
    return this.usuarios.find((u) => u.email === email) ?? null;
  }

  async buscarPorId(id: string): Promise<Usuario | null> {
    return this.usuarios.find((u) => u.id === id) ?? null;
  }

  async crear(datos: NuevoUsuario): Promise<Usuario> {
    const usuario = { ...datos, id: `usuario-${this.usuarios.length + 1}` };
    this.usuarios.push(usuario);
    return usuario;
  }

  async asignarRol(id: string, rol: Rol): Promise<void> {
    const indice = this.usuarios.findIndex((u) => u.id === id);
    this.usuarios[indice] = { ...this.usuarios[indice], rol };
  }
}

export class HasherFalso implements PasswordHasher {
  comparaciones = 0;

  async hash(texto: string): Promise<string> {
    return `hash:${texto}`;
  }

  async comparar(texto: string, hash: string): Promise<boolean> {
    this.comparaciones += 1;
    return hash === `hash:${texto}`;
  }
}

export class TokensFalsos implements TokenService {
  async firmar(contenido: { sub: string; rol: Rol }): Promise<string> {
    return `${contenido.sub}.${contenido.rol}`;
  }

  async verificar(token: string): Promise<{ sub: string; rol: Rol }> {
    const [sub, rol] = token.split('.');
    return { sub, rol: rol as Rol };
  }
}

export class RelojFijo implements Reloj {
  constructor(private instante = new Date('2026-12-30T15:00:00Z')) {}

  ahora(): Date {
    return this.instante;
  }

  avanzarMinutos(minutos: number): void {
    this.instante = new Date(this.instante.getTime() + minutos * 60_000);
  }
}
