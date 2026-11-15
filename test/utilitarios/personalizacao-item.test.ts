import { describe, expect, it } from 'vitest';

import type { GrupoOpcoesPublico } from '@/contratos';
import {
  SEM_ESCOLHAS,
  alternarOpcao,
  escolhidasNoGrupo,
  grupoNoLimite,
  gruposPendentes,
  marcaDeIndisponivel,
  precoDoItem,
  produtoMontavel,
  regraDoGrupo,
  type Escolhas,
} from '@/utilitarios/personalizacao-item';

import {
  grupoAdicionais,
  grupoEmbalagem,
  grupoMolhos,
  grupoPao,
  produtoAcaiSemFrutas,
  produtoMonteSeuLanche,
  produtoRefrigerante,
  produtoXBacon,
} from '../apoio/cardapio-publico';

const [brioche, australiano, semGluten] = grupoPao.opcoes;
const [bacon, ovo, cheddar, picles] = grupoAdicionais.opcoes;
const [caixa, papel] = grupoEmbalagem.opcoes;

/** Marca as opções do grupo, uma por vez, como o cliente faz na tela. */
function marcar(grupo: GrupoOpcoesPublico, ...opcoes: GrupoOpcoesPublico['opcoes']): Escolhas {
  return opcoes.reduce((escolhas, opcao) => alternarOpcao(escolhas, grupo, opcao), SEM_ESCOLHAS);
}

describe('alternarOpcao (RF02)', () => {
  it('marca a opção e desmarca ao tocar de novo', () => {
    const comBacon = marcar(grupoAdicionais, bacon);
    expect(escolhidasNoGrupo(comBacon, grupoAdicionais)).toEqual([bacon.id]);
    expect(escolhidasNoGrupo(alternarOpcao(comBacon, grupoAdicionais, bacon), grupoAdicionais)).toEqual([]);
  });

  it('soma escolhas até o máximo do grupo e não passa dele', () => {
    const noLimite = marcar(grupoAdicionais, bacon, ovo);
    expect(escolhidasNoGrupo(noLimite, grupoAdicionais)).toEqual([bacon.id, ovo.id]);
    expect(alternarOpcao(noLimite, grupoAdicionais, cheddar)).toBe(noLimite);
  });

  it('grupo de uma escolha só troca a escolha', () => {
    expect(escolhidasNoGrupo(marcar(grupoPao, brioche, australiano), grupoPao)).toEqual([australiano.id]);
    expect(escolhidasNoGrupo(marcar(grupoEmbalagem, caixa, papel), grupoEmbalagem)).toEqual([papel.id]);
  });

  it('opção esgotada não pode ser escolhida', () => {
    expect(alternarOpcao(SEM_ESCOLHAS, grupoPao, semGluten)).toBe(SEM_ESCOLHAS);
    expect(alternarOpcao(SEM_ESCOLHAS, grupoAdicionais, picles)).toBe(SEM_ESCOLHAS);
  });

  it('as escolhas de um grupo não mexem nas de outro', () => {
    const escolhas = alternarOpcao(marcar(grupoPao, brioche), grupoAdicionais, bacon);
    expect(escolhidasNoGrupo(escolhas, grupoPao)).toEqual([brioche.id]);
    expect(escolhidasNoGrupo(escolhas, grupoAdicionais)).toEqual([bacon.id]);
  });

  it('não altera as escolhas recebidas', () => {
    const antes = marcar(grupoAdicionais, bacon);
    alternarOpcao(antes, grupoAdicionais, ovo);
    alternarOpcao(antes, grupoAdicionais, bacon);
    expect(escolhidasNoGrupo(antes, grupoAdicionais)).toEqual([bacon.id]);
  });
});

describe('grupoNoLimite', () => {
  it('grupo de várias escolhas fica no limite ao chegar ao máximo', () => {
    expect(grupoNoLimite(grupoAdicionais, marcar(grupoAdicionais, bacon))).toBe(false);
    expect(grupoNoLimite(grupoAdicionais, marcar(grupoAdicionais, bacon, ovo))).toBe(true);
  });

  it('grupo de uma escolha só nunca fica no limite, porque troca a escolha', () => {
    expect(grupoNoLimite(grupoPao, marcar(grupoPao, brioche))).toBe(false);
  });
});

describe('gruposPendentes (RF02)', () => {
  it('lista os grupos obrigatórios que ainda não têm o mínimo de escolhas', () => {
    const produto = { ...produtoMonteSeuLanche, gruposOpcoes: [grupoPao, grupoAdicionais, grupoMolhos] };
    const [maionese, barbecue] = grupoMolhos.opcoes;

    expect(gruposPendentes(produto, SEM_ESCOLHAS)).toEqual([grupoPao, grupoMolhos]);
    const comPao = marcar(grupoPao, brioche);
    expect(gruposPendentes(produto, alternarOpcao(comPao, grupoMolhos, maionese))).toEqual([grupoMolhos]);
    const completo = alternarOpcao(alternarOpcao(comPao, grupoMolhos, maionese), grupoMolhos, barbecue);
    expect(gruposPendentes(produto, completo)).toEqual([]);
  });

  it('produto sem grupos não tem pendência', () => {
    expect(gruposPendentes(produtoRefrigerante, SEM_ESCOLHAS)).toEqual([]);
  });
});

describe('precoDoItem (seção 5.2)', () => {
  it('é o preço base sem adicionais', () => {
    expect(precoDoItem(produtoMonteSeuLanche, SEM_ESCOLHAS)).toBe(2200);
  });

  it('soma o adicional de cada opção marcada, em todos os grupos', () => {
    const escolhas = alternarOpcao(marcar(grupoAdicionais, bacon, ovo), grupoPao, australiano);
    expect(precoDoItem(produtoMonteSeuLanche, escolhas)).toBe(2200 + 400 + 250 + 200);
  });

  it('desmarcar tira o adicional', () => {
    const escolhas = alternarOpcao(marcar(grupoAdicionais, bacon, ovo), grupoAdicionais, bacon);
    expect(precoDoItem(produtoMonteSeuLanche, escolhas)).toBe(2200 + 250);
  });
});

describe('produtoMontavel (dúvida 2)', () => {
  it('é montável quando cada grupo obrigatório tem opções disponíveis bastantes', () => {
    expect(produtoMontavel(produtoMonteSeuLanche)).toBe(true);
    expect(produtoMontavel(produtoRefrigerante)).toBe(true);
    expect(produtoMontavel({ ...produtoRefrigerante, gruposOpcoes: [grupoMolhos] })).toBe(true);
  });

  it('não é montável quando um grupo obrigatório tem menos opções disponíveis que o mínimo', () => {
    expect(produtoMontavel(produtoAcaiSemFrutas)).toBe(false);
  });

  it('grupo opcional sem opções disponíveis não impede montar', () => {
    const tudoEsgotado = { ...grupoAdicionais, opcoes: [picles] };
    expect(produtoMontavel({ ...produtoRefrigerante, gruposOpcoes: [tudoEsgotado] })).toBe(true);
  });
});

describe('regraDoGrupo', () => {
  it.each([
    [{ minimo: 1, maximo: 1 }, 'Escolha 1'],
    [{ minimo: 2, maximo: 2 }, 'Escolha 2'],
    [{ minimo: 2, maximo: 3 }, 'Escolha de 2 a 3'],
    [{ minimo: 0, maximo: 1 }, 'Escolha até 1'],
    [{ minimo: 0, maximo: 2 }, 'Escolha até 2'],
  ])('%o diz "%s"', (limites, texto) => {
    expect(regraDoGrupo({ ...grupoAdicionais, ...limites })).toBe(texto);
  });
});

describe('marcaDeIndisponivel', () => {
  it('esgotado vem antes de qualquer outro motivo', () => {
    expect(marcaDeIndisponivel(produtoXBacon)).toBe('Esgotado');
    expect(marcaDeIndisponivel({ ...produtoAcaiSemFrutas, esgotado: true })).toBe('Esgotado');
  });

  it('produto que não pode ser montado fica indisponível', () => {
    expect(marcaDeIndisponivel(produtoAcaiSemFrutas)).toBe('Indisponível');
  });

  it('produto disponível não tem marca', () => {
    expect(marcaDeIndisponivel(produtoMonteSeuLanche)).toBeNull();
  });
});
