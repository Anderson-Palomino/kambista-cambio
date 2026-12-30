import { Body, Controller, HttpCode, Ip, Post } from '@nestjs/common';
import { IniciarSesion, type SesionIniciada } from '../application/iniciar-sesion';
import { RegistrarUsuario } from '../application/registrar-usuario';
import type { UsuarioPublico } from '../domain/usuario';
import { LoginDto, RegistroDto } from './auth.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registrarUsuario: RegistrarUsuario,
    private readonly iniciarSesion: IniciarSesion,
  ) {}

  @Post('register')
  registrar(@Body() dto: RegistroDto): Promise<UsuarioPublico> {
    return this.registrarUsuario.ejecutar(dto);
  }

  @Post('login')
  @HttpCode(200)
  entrar(@Body() dto: LoginDto, @Ip() ip: string): Promise<SesionIniciada> {
    return this.iniciarSesion.ejecutar({ email: dto.email, password: dto.password, ip });
  }
}
