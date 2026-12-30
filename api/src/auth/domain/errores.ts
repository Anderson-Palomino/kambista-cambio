import { DomainError } from '../../shared/domain/domain-error';

export class EmailYaRegistradoError extends DomainError {
  readonly codigo = 'EMAIL_YA_REGISTRADO';
  readonly tipo = 'conflicto';

  constructor() {
    super('Ya existe una cuenta con ese email');
  }
}

export class CredencialesInvalidasError extends DomainError {
  readonly codigo = 'CREDENCIALES_INVALIDAS';
  readonly tipo = 'autenticacion';

  constructor() {
    super('El email o la contraseña no son correctos');
  }
}

export class TokenInvalidoError extends DomainError {
  readonly codigo = 'TOKEN_INVALIDO';
  readonly tipo = 'autenticacion';

  constructor() {
    super('Tu sesión no es válida o venció. Inicia sesión otra vez');
  }
}

export class DemasiadosIntentosError extends DomainError {
  readonly codigo = 'DEMASIADOS_INTENTOS';
  readonly tipo = 'limite';

  constructor(readonly reintentarEnSegundos: number) {
    super(
      `Demasiados intentos fallidos. Vuelve a intentarlo en ${Math.ceil(reintentarEnSegundos / 60)} minutos`,
    );
  }
}

export class UsuarioNoEncontradoError extends DomainError {
  readonly codigo = 'USUARIO_NO_ENCONTRADO';
  readonly tipo = 'no_encontrado';

  constructor() {
    super('El usuario no existe');
  }
}
