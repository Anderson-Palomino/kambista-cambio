export interface Entorno {
  PORT: number;
  MONGODB_URI: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  CORS_ORIGINS: string[];
  TIPO_CAMBIO_URL: string;
  TIPO_CAMBIO_JOB_HABILITADO: boolean;
  ADMIN_NOMBRE?: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
}

const LARGO_MINIMO_SECRETO = 32;
/** Valores de .env.example: son públicos, así que solo sirven en local. */
const VALORES_DE_EJEMPLO = {
  JWT_SECRET: 'ejemplo-cambia-este-secreto-por-uno-propio',
  ADMIN_PASSWORD: 'cambia-esta-clave',
};

/** Valida las variables al arrancar, para fallar pronto y con un mensaje claro. */
export function validarEntorno(env: Record<string, unknown>): Entorno {
  const texto = (nombre: string): string | undefined => {
    const valor = env[nombre];
    return typeof valor === 'string' && valor.trim() !== '' ? valor.trim() : undefined;
  };
  const obligatorio = (nombre: string): string => {
    const valor = texto(nombre);
    if (!valor) throw new Error(`Falta la variable de entorno ${nombre}`);
    return valor;
  };

  const jwtSecret = obligatorio('JWT_SECRET');
  if (jwtSecret.length < LARGO_MINIMO_SECRETO) {
    throw new Error(`JWT_SECRET debe tener al menos ${LARGO_MINIMO_SECRETO} caracteres`);
  }
  if (texto('NODE_ENV') === 'production') {
    for (const [nombre, ejemplo] of Object.entries(VALORES_DE_EJEMPLO)) {
      if (texto(nombre) === ejemplo) {
        throw new Error(`${nombre} no puede ser el valor de ejemplo en producción`);
      }
    }
  }

  return {
    PORT: leerPuerto(texto('PORT') ?? '3000'),
    MONGODB_URI: obligatorio('MONGODB_URI'),
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: texto('JWT_EXPIRES_IN') ?? '1h',
    CORS_ORIGINS: (texto('CORS_ORIGINS') ?? 'http://localhost:5173').split(',').map(leerOrigen),
    TIPO_CAMBIO_URL:
      texto('TIPO_CAMBIO_URL') ?? 'https://api.apis.net.pe/v1/tipo-cambio-sunat',
    TIPO_CAMBIO_JOB_HABILITADO: texto('TIPO_CAMBIO_JOB_HABILITADO') !== 'false',
    ADMIN_NOMBRE: texto('ADMIN_NOMBRE'),
    ADMIN_EMAIL: texto('ADMIN_EMAIL'),
    ADMIN_PASSWORD: texto('ADMIN_PASSWORD'),
  };
}

function leerPuerto(valor: string): number {
  const puerto = Number(valor);
  if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
    throw new Error('PORT debe ser un número entre 1 y 65535');
  }
  return puerto;
}

function leerOrigen(valor: string): string {
  try {
    return new URL(valor.trim()).origin;
  } catch {
    throw new Error(`CORS_ORIGINS contiene un origen inválido: "${valor.trim()}"`);
  }
}
