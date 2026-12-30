export const MONEDAS = ['USD', 'PEN'] as const;

export type Moneda = (typeof MONEDAS)[number];
