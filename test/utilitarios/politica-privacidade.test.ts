import { describe, expect, it } from 'vitest';

import { MARCADOR_NOME_LOJA, MARCADOR_TELEFONE_LOJA } from '@/contratos/comum/politica-privacidade';
import { TEXTO_POLITICA_PRIVACIDADE } from '@/contratos/comum/politica-privacidade';
import { interpretarPolitica, preencherPolitica } from '@/utilitarios/politica-privacidade';

describe('preencherPolitica', () => {
  const texto = `Loja ${MARCADOR_NOME_LOJA} e de novo ${MARCADOR_NOME_LOJA}.\n\nTelefone da loja: ${MARCADOR_TELEFONE_LOJA}\n\nFim`;

  it('troca todos os marcadores pelo nome e pelo telefone formatado', () => {
    expect(preencherPolitica(texto, { nome: 'Lanche do Zé', telefone: '11987654321' })).toBe(
      'Loja Lanche do Zé e de novo Lanche do Zé.\n\nTelefone da loja: (11) 98765-4321\n\nFim',
    );
  });

  it('sem telefone, tira a linha inteira do marcador (E7-10 (a))', () => {
    expect(preencherPolitica(texto, { nome: 'Lanche do Zé', telefone: null })).toBe('Loja Lanche do Zé e de novo Lanche do Zé.\n\n\nFim');
  });

  it('não interpreta $ do nome como padrão de troca', () => {
    expect(preencherPolitica(MARCADOR_NOME_LOJA, { nome: "Zé $& $1 $'", telefone: null })).toBe("Zé $& $1 $'");
  });

  it('na política real, nenhum marcador sobra, com ou sem telefone', () => {
    for (const telefone of ['11987654321', null]) {
      const pronto = preencherPolitica(TEXTO_POLITICA_PRIVACIDADE, { nome: 'Lanche do Zé', telefone });
      expect(pronto).not.toContain('{{');
      expect(pronto.includes('(11) 98765-4321')).toBe(telefone !== null);
    }
  });
});

describe('interpretarPolitica', () => {
  it('reconhece títulos, parágrafo com negrito, lista e tabela', () => {
    const blocos = interpretarPolitica(
      ['## Título', '', 'Texto **forte** fim', '', '### Sub', '', '- um', '- **dois**', '', '| A | B |', '| --- | --- |', '| 1 | 2 |'].join('\n'),
    );

    expect(blocos).toEqual([
      { tipo: 'titulo', nivel: 2, texto: [{ texto: 'Título', negrito: false }] },
      {
        tipo: 'paragrafo',
        texto: [
          { texto: 'Texto ', negrito: false },
          { texto: 'forte', negrito: true },
          { texto: ' fim', negrito: false },
        ],
      },
      { tipo: 'titulo', nivel: 3, texto: [{ texto: 'Sub', negrito: false }] },
      {
        tipo: 'lista',
        itens: [[{ texto: 'um', negrito: false }], [{ texto: 'dois', negrito: true }]],
      },
      {
        tipo: 'tabela',
        cabecalho: [[{ texto: 'A', negrito: false }], [{ texto: 'B', negrito: false }]],
        linhas: [[[{ texto: '1', negrito: false }], [{ texto: '2', negrito: false }]]],
      },
    ]);
  });

  it('lista colada ao parágrafo vira dois blocos', () => {
    const blocos = interpretarPolitica('Dados:\n- a\n- b');

    expect(blocos.map((bloco) => bloco.tipo)).toEqual(['paragrafo', 'lista']);
  });

  it('junta linhas seguidas de texto num só parágrafo e ignora linhas em branco repetidas', () => {
    const blocos = interpretarPolitica('a\nb\n\n\n\nc');

    expect(blocos).toHaveLength(2);
  });

  it('a política real tem títulos, listas e uma tabela', () => {
    const tipos = new Set(interpretarPolitica(TEXTO_POLITICA_PRIVACIDADE).map((bloco) => bloco.tipo));

    expect([...tipos].sort()).toEqual(['lista', 'paragrafo', 'tabela', 'titulo']);
  });
});
