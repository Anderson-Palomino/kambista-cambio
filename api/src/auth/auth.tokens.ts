/** Las interfaces no existen en ejecución: estos símbolos identifican cada puerto al inyectar. */
export const USUARIO_REPOSITORY = Symbol('UsuarioRepository');
export const PASSWORD_HASHER = Symbol('PasswordHasher');
export const TOKEN_SERVICE = Symbol('TokenService');
export const LIMITADOR_INTENTOS = Symbol('LimitadorIntentos');
