import { HistorialDto } from './transacciones.dto';

describe('HistorialDto', () => {
  it.each([
    ['sin page ni limit pide todo', {}, undefined],
    ['solo con page usa páginas de 20', { page: 2 }, { numero: 2, tamano: 20 }],
    ['solo con limit empieza en la primera', { limit: 5 }, { numero: 1, tamano: 5 }],
    ['respeta ambos', { page: 3, limit: 50 }, { numero: 3, tamano: 50 }],
  ])('%s', (_caso, query, pagina) => {
    expect(Object.assign(new HistorialDto(), query).pagina).toEqual(pagina);
  });
});
