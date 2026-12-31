import { ArgumentsHost, BadRequestException, Logger } from '@nestjs/common';
import { DomainError, TipoError } from '../domain/domain-error';
import { DomainErrorFilter } from './domain-error.filter';

class ErrorDePrueba extends DomainError {
  readonly codigo = 'ERROR_DE_PRUEBA';
  constructor(
    readonly tipo: TipoError,
    readonly reintentarEnSegundos?: number,
  ) {
    super('Mensaje de prueba');
  }
}

function capturar(error: unknown) {
  const respuesta = {
    estado: 0,
    cuerpo: {} as Record<string, unknown>,
    cabeceras: {} as Record<string, string>,
    status(codigo: number) {
      this.estado = codigo;
      return this;
    },
    json(cuerpo: Record<string, unknown>) {
      this.cuerpo = cuerpo;
      return this;
    },
    setHeader(nombre: string, valor: string) {
      this.cabeceras[nombre] = valor;
    },
  };
  const host = { switchToHttp: () => ({ getResponse: () => respuesta }) };
  new DomainErrorFilter().catch(error, host as unknown as ArgumentsHost);
  return respuesta;
}

describe('DomainErrorFilter', () => {
  it.each<[TipoError, number]>([
    ['validacion', 400],
    ['autenticacion', 401],
    ['no_encontrado', 404],
    ['conflicto', 409],
    ['regla_negocio', 422],
    ['limite', 429],
    ['no_disponible', 503],
  ])('traduce %s a HTTP %i', (tipo, estado) => {
    const respuesta = capturar(new ErrorDePrueba(tipo));
    expect(respuesta.estado).toBe(estado);
    expect(respuesta.cuerpo).toEqual({ codigo: 'ERROR_DE_PRUEBA', mensaje: 'Mensaje de prueba' });
  });

  it('informa cuándo reintentar', () => {
    expect(capturar(new ErrorDePrueba('limite', 90)).cabeceras['Retry-After']).toBe('90');
  });

  it('devuelve los detalles de validación de Nest con el formato común', () => {
    const respuesta = capturar(new BadRequestException(['El email no es válido']));
    expect(respuesta.estado).toBe(400);
    expect(respuesta.cuerpo).toEqual({
      codigo: 'DATOS_INVALIDOS',
      mensaje: 'Revisa los datos enviados',
      detalles: ['El email no es válido'],
    });
  });

  it('respeta el código de los errores HTTP externos, como un cuerpo demasiado grande', () => {
    const error = Object.assign(new Error('request entity too large'), { statusCode: 413 });
    expect(capturar(error).estado).toBe(413);
  });

  it('responde 500 sin exponer el mensaje interno', () => {
    const registro = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const respuesta = capturar(new Error('clave secreta en la conexión'));
    expect(respuesta.estado).toBe(500);
    expect(JSON.stringify(respuesta.cuerpo)).not.toContain('secreta');
    expect(registro).toHaveBeenCalled();
    registro.mockRestore();
  });
});
