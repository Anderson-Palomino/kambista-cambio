import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiResponse } from '@nestjs/swagger';

export class ErrorDoc {
  @ApiProperty({ example: 'MONTO_INVALIDO' })
  codigo!: string;

  @ApiProperty({ example: 'El monto debe ser mayor a cero' })
  mensaje!: string;

  @ApiPropertyOptional({ type: [String], description: 'Solo en errores de formato' })
  detalles?: string[];
}

/** Documenta varios errores con el formato común: { 401: 'Sin token', ... }. */
export function ApiErrores(errores: Record<number, string>) {
  return applyDecorators(
    ...Object.entries(errores).map(([estado, description]) =>
      ApiResponse({ status: Number(estado), description, type: ErrorDoc }),
    ),
  );
}
