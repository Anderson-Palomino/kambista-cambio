import { Transform } from 'class-transformer';

/** Quita los espacios de los extremos antes de validar el texto. */
export function Recortar(): PropertyDecorator {
  return Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
}
