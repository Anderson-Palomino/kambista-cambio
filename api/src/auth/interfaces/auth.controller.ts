import { Body, Controller, HttpCode, Ip, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrores } from '../../shared/interfaces/error.doc';
import { IniciarSesion, type SesionIniciada } from '../application/iniciar-sesion';
import { RegistrarUsuario } from '../application/registrar-usuario';
import type { UsuarioPublico } from '../domain/usuario';
import { SesionDoc, UsuarioDoc } from './auth.doc';
import { LoginDto, RegistroDto } from './auth.dto';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly registrarUsuario: RegistrarUsuario,
    private readonly iniciarSesion: IniciarSesion,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Registrar un usuario', description: 'El rol siempre es user.' })
  @ApiCreatedResponse({ type: UsuarioDoc })
  @ApiErrores({ 400: 'Datos inválidos', 409: 'El email ya está registrado' })
  registrar(@Body() dto: RegistroDto): Promise<UsuarioPublico> {
    return this.registrarUsuario.ejecutar(dto);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Iniciar sesión' })
  @ApiOkResponse({ type: SesionDoc })
  @ApiErrores({
    400: 'Datos inválidos',
    401: 'Email o contraseña incorrectos',
    429: 'Más de 5 intentos fallidos en 15 minutos. Incluye Retry-After en segundos',
  })
  entrar(@Body() dto: LoginDto, @Ip() ip: string): Promise<SesionIniciada> {
    return this.iniciarSesion.ejecutar({ email: dto.email, password: dto.password, ip });
  }
}
