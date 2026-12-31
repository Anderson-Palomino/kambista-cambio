const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** La API usa bcrypt, que ignora lo que pasa de 72 bytes. */
const MAXIMO_BYTES = 72;

export function validarEmail(email: string): string | undefined {
  if (!email.trim()) return 'Ingresa tu email';
  if (!FORMATO_EMAIL.test(email.trim())) return 'Escribe un email como nombre@correo.com';
}

export function validarNombre(nombre: string): string | undefined {
  if (!nombre.trim()) return 'Ingresa tu nombre';
  if (nombre.trim().length > 100) return 'Usa como máximo 100 caracteres';
}

export function validarPasswordNueva(password: string): string | undefined {
  if (!password) return 'Crea una contraseña';
  if (password.length < 8) return 'Usa al menos 8 caracteres';
  if (new TextEncoder().encode(password).length > MAXIMO_BYTES) {
    return 'La contraseña es demasiado larga';
  }
}
