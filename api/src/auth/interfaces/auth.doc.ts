import { ApiProperty } from '@nestjs/swagger';
import type { SesionIniciada } from '../application/iniciar-sesion';
import type { Rol, UsuarioPublico } from '../domain/usuario';

export class UsuarioDoc implements UsuarioPublico {
  @ApiProperty({ example: '6773f1c2a4b5c6d7e8f90123' })
  id!: string;

  @ApiProperty({ example: 'Juan Pérez' })
  nombre!: string;

  @ApiProperty({ example: 'juan@example.com' })
  email!: string;

  @ApiProperty({ enum: ['user', 'admin'], example: 'user' })
  rol!: Rol;
}

export class SesionDoc implements SesionIniciada {
  @ApiProperty({ example: 'eyJhbGci...' })
  access_token!: string;

  @ApiProperty({ type: UsuarioDoc })
  usuario!: UsuarioDoc;
}
