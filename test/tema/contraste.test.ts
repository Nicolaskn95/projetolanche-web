import { describe, expect, it } from 'vitest';

import { COR_PRINCIPAL_PADRAO } from '@/contratos';
import { corDeContraste, regraCssTema, variaveisTema } from '@/tema/contraste';

const PRETO = '#000000';
const BRANCO = '#ffffff';

describe('corDeContraste', () => {
  it.each([
    ['branco', '#FFFFFF'],
    ['amarelo', '#FFD600'],
    ['vermelho puro', '#FF0000'],
    ['verde puro', '#00FF00'],
    ['cinza logo acima do meio', '#757575'],
    ['claro em minúsculas', '#fde68a'],
  ])('cor clara (%s) dá texto preto', (_nome, cor) => {
    expect(corDeContraste(cor)).toBe(PRETO);
  });

  it.each([
    ['preto', '#000000'],
    ['azul-marinho', '#1E3A8A'],
    ['azul puro', '#0000FF'],
    ['cinza logo abaixo do meio', '#747474'],
    ['cor padrão da plataforma', COR_PRINCIPAL_PADRAO],
  ])('cor escura (%s) dá texto branco', (_nome, cor) => {
    expect(corDeContraste(cor)).toBe(BRANCO);
  });
});

describe('variaveisTema', () => {
  it('põe a cor principal e a de contraste nas variáveis CSS do tema', () => {
    expect(variaveisTema('#FFD600')).toEqual({
      '--cor-principal': '#FFD600',
      '--cor-principal-contraste': PRETO,
    });
    expect(variaveisTema('#1E3A8A')).toEqual({
      '--cor-principal': '#1E3A8A',
      '--cor-principal-contraste': BRANCO,
    });
  });
});

describe('regraCssTema', () => {
  it('escreve no :root a cor da loja e a cor de texto legível sobre ela', () => {
    expect(regraCssTema('#1D4ED8')).toBe(
      ':root{--cor-principal:#1D4ED8;--cor-principal-contraste:#ffffff}',
    );
    expect(regraCssTema('#FACC15')).toBe(
      ':root{--cor-principal:#FACC15;--cor-principal-contraste:#000000}',
    );
  });
});
