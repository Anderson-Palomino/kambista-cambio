import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/** Detecta la mitad suelta de un par Unicode, como un emoji cortado. */
const UNICODE_ROTO = /\p{Surrogate}/u;

/**
 * Corre antes de ValidationPipe, porque algunos validadores de class-validator lanzan
 * URIError con estos textos y la respuesta sería un 500. Los DTO son planos.
 */
@Injectable()
export class TextoValidoPipe implements PipeTransform {
  transform(valor: unknown): unknown {
    if (typeof valor !== 'object' || valor === null) return valor;

    const detalles = Object.entries(valor)
      .filter(([, texto]) => typeof texto === 'string' && UNICODE_ROTO.test(texto))
      .map(([campo]) => `El campo ${campo} contiene caracteres no válidos`);
    if (detalles.length > 0) throw new BadRequestException(detalles);
    return valor;
  }
}
