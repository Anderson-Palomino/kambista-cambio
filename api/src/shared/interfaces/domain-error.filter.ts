import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { DomainError, TipoError } from '../domain/domain-error';

export interface CuerpoError {
  codigo: string;
  mensaje: string;
  detalles?: string[];
}

const ESTADO_POR_TIPO: Record<TipoError, number> = {
  validacion: 400,
  autenticacion: 401,
  no_encontrado: 404,
  conflicto: 409,
  regla_negocio: 422,
  limite: 429,
  no_disponible: 503,
};

const CUERPO_POR_ESTADO: Record<number, CuerpoError> = {
  400: { codigo: 'DATOS_INVALIDOS', mensaje: 'Revisa los datos enviados' },
  401: { codigo: 'NO_AUTENTICADO', mensaje: 'Inicia sesión para continuar' },
  404: { codigo: 'RUTA_NO_ENCONTRADA', mensaje: 'La ruta solicitada no existe' },
  413: { codigo: 'SOLICITUD_MUY_GRANDE', mensaje: 'La solicitud es demasiado grande' },
};

/** Traduce cualquier error al formato { codigo, mensaje, detalles? }. */
@Catch()
export class DomainErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainErrorFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const respuesta = host.switchToHttp().getResponse<Response>();

    if (error instanceof DomainError) {
      if (error.reintentarEnSegundos !== undefined) {
        respuesta.setHeader('Retry-After', String(error.reintentarEnSegundos));
      }
      respuesta
        .status(ESTADO_POR_TIPO[error.tipo])
        .json({ codigo: error.codigo, mensaje: error.message });
      return;
    }

    const estado = obtenerEstado(error);
    if (estado >= 500) {
      this.logger.error('Error no controlado', error instanceof Error ? error.stack : undefined);
      respuesta.status(estado).json({
        codigo: 'ERROR_INTERNO',
        mensaje: 'Ocurrió un error inesperado. Inténtalo otra vez',
      });
      return;
    }

    const cuerpo = CUERPO_POR_ESTADO[estado] ?? {
      codigo: 'SOLICITUD_INVALIDA',
      mensaje: 'No se pudo procesar la solicitud',
    };
    const detalles = obtenerDetalles(error);
    respuesta.status(estado).json(detalles ? { ...cuerpo, detalles } : cuerpo);
  }
}

function obtenerEstado(error: unknown): number {
  if (error instanceof HttpException) return error.getStatus();
  // Express y sus middlewares informan el estado en "statusCode".
  const estado = (error as { statusCode?: unknown } | null)?.statusCode;
  return typeof estado === 'number' && estado >= 400 && estado < 500 ? estado : 500;
}

function obtenerDetalles(error: unknown): string[] | undefined {
  if (!(error instanceof HttpException)) return undefined;
  const respuesta = error.getResponse();
  if (typeof respuesta === 'string') return undefined;
  const { message } = respuesta as { message?: unknown };
  return Array.isArray(message) ? message : undefined;
}
