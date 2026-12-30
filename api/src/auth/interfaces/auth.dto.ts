import { IsByteLength, IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { Recortar } from '../../shared/interfaces/recortar';

/** bcrypt ignora lo que pasa de 72 bytes, así que no se aceptan contraseñas más largas. */
const MAXIMO_BYTES_BCRYPT = 72;

export class RegistroDto {
  @Recortar()
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(100, { message: 'El nombre admite como máximo 100 caracteres' })
  nombre!: string;

  @Recortar()
  @IsEmail({}, { message: 'El email no es válido' })
  email!: string;

  @IsString({ message: 'La contraseña es obligatoria' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @IsByteLength(0, MAXIMO_BYTES_BCRYPT, { message: 'La contraseña es demasiado larga' })
  password!: string;
}

export class LoginDto {
  @Recortar()
  @IsEmail({}, { message: 'El email no es válido' })
  email!: string;

  @IsString({ message: 'La contraseña es obligatoria' })
  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  password!: string;
}
