export class ErrorApi extends Error {
  readonly codigo: string;
  /** Código HTTP, o 0 si no hubo respuesta: no se sabe si la API procesó la petición. */
  readonly estado: number;
  readonly detalles: string[];
  readonly reintentarEnSegundos?: number;

  constructor(datos: {
    mensaje: string;
    codigo: string;
    estado: number;
    detalles?: string[];
    reintentarEnSegundos?: number;
  }) {
    super(datos.mensaje);
    this.codigo = datos.codigo;
    this.estado = datos.estado;
    this.detalles = datos.detalles ?? [];
    this.reintentarEnSegundos = datos.reintentarEnSegundos;
  }
}

/** Texto para mostrar: los detalles de validación si existen, o el mensaje general. */
export function mensajeDe(error: unknown): string {
  if (!(error instanceof ErrorApi)) return 'Ocurrió un error inesperado. Inténtalo otra vez';
  return error.detalles.length > 0 ? error.detalles.join('. ') : error.message;
}
