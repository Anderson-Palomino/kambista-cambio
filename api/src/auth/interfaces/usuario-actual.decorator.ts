import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { PeticionAutenticada, UsuarioAutenticado } from './jwt-auth.guard';

/** Entrega el usuario que JwtAuthGuard identificó. */
export const UsuarioActual = createParamDecorator(
  (_dato: unknown, contexto: ExecutionContext): UsuarioAutenticado =>
    contexto.switchToHttp().getRequest<PeticionAutenticada>().usuario,
);
