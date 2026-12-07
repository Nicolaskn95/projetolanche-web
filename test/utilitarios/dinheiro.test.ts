import { describe, expect, it } from 'vitest';

import {
  centavosEmTextoReais,
  formatarCentavos,
  reaisParaCentavos,
} from '@/utilitarios/dinheiro';

describe('formatarCentavos', () => {
  it.each([
    [400, 'R$ 4,00'],
    [0, 'R$ 0,00'],
    [123456, 'R$ 1.234,56'],
  ])('%i centavos aparecem como %s', (centavos, texto) => {
    expect(formatarCentavos(centavos).replace(/\s/u, ' ')).toBe(texto);
  });
});

describe('centavosEmTextoReais', () => {
  it.each([
    [450, '4,50'],
    [5, '0,05'],
    [0, '0,00'],
    [1000000, '10000,00'],
  ])('%i vira o texto %s, pronto para editar', (centavos, texto) => {
    expect(centavosEmTextoReais(centavos)).toBe(texto);
  });
});

describe('reaisParaCentavos', () => {
  it.each([
    ['4,50', 450],
    ['4,5', 450],
    ['4', 400],
    ['4,', 400],
    ['0,05', 5],
    [',5', 50],
    ['', 0],
    ['1000', 100000],
  ])('"%s" reais são %i centavos', (texto, centavos) => {
    expect(reaisParaCentavos(texto)).toBe(centavos);
  });
});
