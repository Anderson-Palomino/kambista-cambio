/** Angosta la letra cuando la cifra crece, para que entre completa sin achicarse. */
export function anchoCifra(texto: string): { fontStretch: string } {
  const ancho = texto.length <= 8 ? 100 : texto.length <= 10 ? 86 : texto.length <= 12 ? 74 : 62;
  return { fontStretch: `${ancho}%` };
}
