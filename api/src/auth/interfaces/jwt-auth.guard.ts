import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import type { TokenService } from '../application/puertos';
import { TOKEN_SERVICE } from '../auth.tokens';
import { TokenInvalidoError } from '../domain/errores';
import type { Rol } from '../domain/usuario';

export interface UsuarioAutenticado {
  id: string;
  rol: Rol;
}

export type PeticionAutenticada = Request & { usuario: UsuarioAutenticado };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(@Inject(TOKEN_SERVICE) private readonly tokens: TokenService) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const peticion = contexto.switchToHttp().getRequest<PeticionAutenticada>();
    const [esquema, token] = peticion.headers.authorization?.split(' ') ?? [];
    if (esquema?.toLowerCase() !== 'bearer' || !token) throw new TokenInvalidoError();

    const { sub, rol } = await this.tokens.verificar(token);
    peticion.usuario = { id: sub, rol };
    return true;
  }
}
