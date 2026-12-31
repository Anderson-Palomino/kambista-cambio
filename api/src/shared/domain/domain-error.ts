export type TipoError =
  | 'validacion'
  | 'autenticacion'
  | 'no_encontrado'
  | 'conflicto'
  | 'regla_negocio'
  | 'limite'
  | 'no_disponible';

/** Error de negocio. No sabe de HTTP: la capa de interfaces decide el código de estado. */
export abstract class DomainError extends Error {
  abstract readonly codigo: string;
  abstract readonly tipo: TipoError;
  readonly reintentarEnSegundos?: number;
}
