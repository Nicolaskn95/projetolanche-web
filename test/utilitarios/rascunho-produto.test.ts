import { describe, expect, it } from 'vitest';

import { MAXIMO_GRUPOS_POR_PRODUTO, salvarProdutoEntradaSchema } from '@/contratos';
import {
  comGrupoMovidoNoProduto,
  comGrupoNoProduto,
  entradaDoProduto,
  esquemaDoProduto,
  gruposDoRascunho,
  gruposForaDoProduto,
  rascunhoDoProduto,
  semGrupoNoProduto,
} from '@/utilitarios/rascunho-produto';

import { categoriaLanches, grupoAdicionais, grupoPontoCarne, produtoXSalada } from '../apoio/cardapio';

const novo = rascunhoDoProduto(categoriaLanches.id);

describe('rascunhoDoProduto', () => {
  it('produto novo: em branco, na categoria dada e sem grupos', () => {
    expect(novo).toEqual({ categoriaId: categoriaLanches.id, nome: '', descricao: '', preco: '', gruposOpcoesIds: [] });
  });

  it('produto salvo: os campos dele, com o preço em reais', () => {
    expect(rascunhoDoProduto(categoriaLanches.id, { ...produtoXSalada, preco: 2590 })).toEqual({
      categoriaId: produtoXSalada.categoriaId,
      nome: 'X-Salada',
      descricao: 'Pão, hambúrguer, queijo, alface e tomate.',
      preco: '25,90',
      gruposOpcoesIds: [grupoAdicionais.id],
    });
  });
});

describe('grupos do produto', () => {
  it('acrescenta o grupo no fim, na ordem escolhida, sem repetir', () => {
    const dois = comGrupoNoProduto(comGrupoNoProduto(novo, grupoPontoCarne.id), grupoAdicionais.id);

    expect(dois.gruposOpcoesIds).toEqual([grupoPontoCarne.id, grupoAdicionais.id]);
    expect(comGrupoNoProduto(dois, grupoPontoCarne.id).gruposOpcoesIds).toEqual([grupoPontoCarne.id, grupoAdicionais.id]);
  });

  it(`não passa de ${MAXIMO_GRUPOS_POR_PRODUTO} grupos`, () => {
    const ids = Array.from({ length: MAXIMO_GRUPOS_POR_PRODUTO }, (_, i) => `65f1a2b3c4d5e6f7081930${String(i).padStart(2, '0')}`);
    const cheio = { ...novo, gruposOpcoesIds: ids };

    expect(comGrupoNoProduto(cheio, grupoAdicionais.id).gruposOpcoesIds).toEqual(ids);
  });

  it('move o grupo uma posição e tira o grupo', () => {
    const dois = { ...novo, gruposOpcoesIds: [grupoAdicionais.id, grupoPontoCarne.id] };

    expect(comGrupoMovidoNoProduto(dois, grupoPontoCarne.id, -1).gruposOpcoesIds).toEqual([
      grupoPontoCarne.id,
      grupoAdicionais.id,
    ]);
    expect(semGrupoNoProduto(dois, grupoAdicionais.id).gruposOpcoesIds).toEqual([grupoPontoCarne.id]);
  });

  it('os grupos que ainda podem entrar são os que o produto não tem', () => {
    const comAdicionais = { ...novo, gruposOpcoesIds: [grupoAdicionais.id] };

    expect(gruposForaDoProduto(comAdicionais, [grupoAdicionais, grupoPontoCarne])).toEqual([grupoPontoCarne]);
  });
});

describe('gruposDoRascunho', () => {
  it('os grupos escolhidos, na ordem do produto, sem os que foram excluídos enquanto o formulário estava aberto', () => {
    const rascunho = { ...novo, gruposOpcoesIds: [grupoPontoCarne.id, '65f1a2b3c4d5e6f708192dff', grupoAdicionais.id] };

    expect(gruposDoRascunho(rascunho, [grupoAdicionais, grupoPontoCarne])).toEqual([grupoPontoCarne, grupoAdicionais]);
  });
});

describe('entradaDoProduto', () => {
  it('não envia grupo que já não existe na loja', () => {
    const rascunho = { ...novo, gruposOpcoesIds: ['65f1a2b3c4d5e6f708192dff', grupoAdicionais.id] };

    expect(entradaDoProduto(rascunho, [grupoAdicionais]).gruposOpcoesIds).toEqual([grupoAdicionais.id]);
  });

  it('o preço vai em centavos inteiros e os grupos na ordem da tela', () => {
    const rascunho = {
      categoriaId: categoriaLanches.id,
      nome: 'X-Bacon',
      descricao: '',
      preco: '27,5',
      gruposOpcoesIds: [grupoPontoCarne.id, grupoAdicionais.id],
    };

    const entrada = entradaDoProduto(rascunho, [grupoAdicionais, grupoPontoCarne]);

    expect(entrada).toEqual({ ...rascunho, preco: 2750 });
    expect(salvarProdutoEntradaSchema.parse(entrada)).toEqual(entrada);
  });
});

describe('preço obrigatório (decisão 2 da etapa 1)', () => {
  const preenchido = { ...novo, nome: 'X-Bacon' };
  const MENSAGEM = 'Informe o preço do produto. Para um item sem custo, digite 0.';

  function errosDoPreco(preco: string) {
    const resultado = esquemaDoProduto.safeParse(entradaDoProduto({ ...preenchido, preco }, []));
    return resultado.success ? [] : resultado.error.issues.filter((problema) => problema.path[0] === 'preco').map((problema) => problema.message);
  }

  it.each(['', ','])('o campo sem nenhum algarismo ("%s") não vira R$ 0,00: vai sem preço', (preco) => {
    expect(entradaDoProduto({ ...preenchido, preco }, []).preco).toBeUndefined();
    expect(errosDoPreco(preco)).toEqual([MENSAGEM]);
  });

  it.each([
    ['0', 0],
    ['0,00', 0],
    [',5', 50],
  ])('"%s" digitado é aceito como %i centavos', (preco, centavos) => {
    expect(errosDoPreco(preco)).toEqual([]);
    expect(esquemaDoProduto.parse(entradaDoProduto({ ...preenchido, preco }, [])).preco).toBe(centavos);
  });

  it('mantém as regras do contrato para o valor digitado', () => {
    expect(errosDoPreco('99999999')).toEqual(['O valor é maior que o permitido.']);
  });
});
