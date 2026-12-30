import { CredencialesInvalidasError, DemasiadosIntentosError } from '../domain/errores';
import { aUsuarioPublico, normalizarEmail, UsuarioPublico } from '../domain/usuario';
import type { UsuarioRepository } from '../domain/usuario.repository';
import type { LimitadorIntentos, PasswordHasher, TokenService } from './puertos';

export interface DatosLogin {
  email: string;
  password: string;
  ip: string;
}

export interface SesionIniciada {
  access_token: string;
  usuario: UsuarioPublico;
}

export class IniciarSesion {
  /** Se compara contra este hash si el email no existe, para tardar lo mismo en ambos casos. */
  private readonly hashSenuelo: Promise<string>;

  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly limitador: LimitadorIntentos,
  ) {
    this.hashSenuelo = hasher.hash('contraseña-señuelo');
  }

  async ejecutar({ email: emailRecibido, password, ip }: DatosLogin): Promise<SesionIniciada> {
    const email = normalizarEmail(emailRecibido);
    const clave = `${email}|${ip}`;

    // Se cuenta antes de comparar: así una ráfaga en paralelo no evade el límite.
    const intento = this.limitador.consumir(clave);
    if (!intento.permitido) throw new DemasiadosIntentosError(intento.reintentarEnSegundos);

    const usuario = await this.usuarios.buscarPorEmail(email);
    const hash = usuario?.passwordHash ?? (await this.hashSenuelo);
    const coincide = await this.hasher.comparar(password, hash);
    if (!usuario || !coincide) throw new CredencialesInvalidasError();

    this.limitador.limpiar(clave);
    return {
      access_token: await this.tokens.firmar({ sub: usuario.id, rol: usuario.rol }),
      usuario: aUsuarioPublico(usuario),
    };
  }
}
