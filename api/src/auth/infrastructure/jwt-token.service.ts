import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { ContenidoToken, TokenService } from '../application/puertos';
import { TokenInvalidoError } from '../domain/errores';

@Injectable()
export class JwtTokenService implements TokenService {
  constructor(private readonly jwt: JwtService) {}

  firmar(contenido: ContenidoToken): Promise<string> {
    return this.jwt.signAsync(contenido);
  }

  async verificar(token: string): Promise<ContenidoToken> {
    try {
      const { sub, rol } = await this.jwt.verifyAsync<ContenidoToken>(token);
      return { sub, rol };
    } catch {
      throw new TokenInvalidoError();
    }
  }
}
