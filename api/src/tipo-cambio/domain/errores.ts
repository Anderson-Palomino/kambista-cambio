import { DomainError } from '../../shared/domain/domain-error';

export class TipoCambioInvalidoError extends DomainError {
  readonly codigo = 'TIPO_CAMBIO_INVALIDO';
  readonly tipo = 'regla_negocio';

  constructor() {
    super('La compra y la venta deben ser mayores a cero');
  }
}

export class TipoCambioNoDisponibleError extends DomainError {
  readonly codigo = 'TIPO_CAMBIO_NO_DISPONIBLE';
  readonly tipo = 'no_disponible';

  constructor() {
    super('Todavía no hay un tipo de cambio registrado. Inténtalo en unos segundos');
  }
}
