import type { INestApplicationContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AsegurarAdmin, type ResultadoAdmin } from '../auth/application/asegurar-admin';
import { RegistroDto } from '../auth/interfaces/auth.dto';

const MENSAJES: Record<ResultadoAdmin, string> = {
  creado: 'Administrador creado',
  promovido: 'El usuario ya existía: ahora es administrador y conserva su contraseña original',
  sin_cambios: 'El usuario ya era administrador: no se cambió nada',
};

export async function ejecutarSeedAdmin(contexto: INestApplicationContext): Promise<string> {
  const config = contexto.get(ConfigService);
  const leer = (nombre: string): string => {
    const valor = config.get<string>(nombre);
    if (!valor) throw new Error(`Falta la variable de entorno ${nombre}`);
    return valor;
  };

  const datos = plainToInstance(RegistroDto, {
    nombre: leer('ADMIN_NOMBRE'),
    email: leer('ADMIN_EMAIL'),
    password: leer('ADMIN_PASSWORD'),
  });
  const errores = await validate(datos);
  if (errores.length > 0) {
    throw new Error(errores.flatMap((e) => Object.values(e.constraints ?? {})).join('. '));
  }

  const resultado = await contexto.get(AsegurarAdmin).ejecutar(datos);
  return `${MENSAJES[resultado]} (${datos.email})`;
}

async function iniciar(): Promise<void> {
  // El seed no necesita consultar el tipo de cambio.
  process.env.TIPO_CAMBIO_JOB_HABILITADO = 'false';
  const { AppModule } = await import('../app.module');
  const contexto = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    console.log(await ejecutarSeedAdmin(contexto));
  } finally {
    await contexto.close();
  }
}

if (require.main === module) {
  iniciar().catch((error: Error) => {
    console.error(`No se pudo crear el administrador: ${error.message}`);
    process.exitCode = 1;
  });
}
