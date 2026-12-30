import { DomainError } from '../../shared/domain/domain-error';

export class MonedasIgualesError extends DomainError {
  readonly codigo = 'MONEDAS_IGUALES';
  readonly tipo = 'regla_negocio';

  constructor() {
    super('La moneda de origen y la de destino deben ser distintas');
  }
}

export class ResultadoCeroError extends DomainError {
  readonly codigo = 'RESULTADO_CERO';
  readonly tipo = 'regla_negocio';

  constructor() {
    super('El monto es muy pequeño: al cambiarlo recibirías 0.00');
  }
}

export class RangoFechasInvalidoError extends DomainError {
  readonly codigo = 'RANGO_FECHAS_INVALIDO';
  readonly tipo = 'validacion';
}
