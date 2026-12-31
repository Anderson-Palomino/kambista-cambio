import { DomainError } from './domain-error';

export class MontoInvalidoError extends DomainError {
  readonly codigo = 'MONTO_INVALIDO';
  readonly tipo = 'regla_negocio';
}
