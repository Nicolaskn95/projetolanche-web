import { beforeEach, describe, expect, it, vi } from 'vitest';

import { criarArmazemCarrinho } from '@/carrinho/armazem-carrinho';
import { adicionarLinha, alterarQuantidade, linhaDoItem, novoCarrinho } from '@/carrinho/carrinho';

import { produtoRefrigerante, produtoXBurguer } from '../apoio/cardapio-publico';

const CHAVE = '3b241101-e2bb-4255-8caf-4136c566a962';
const OUTRA_CHAVE = '9c1f8a0e-5d2b-4c3a-9e7f-2a1b3c4d5e6f';

function geradorDeChaves(...chaves: string[]) {
  return vi.fn(() => chaves.shift() ?? 'sem-chave');
}

const refri = linhaDoItem(produtoRefrigerante, {}, 'refri');

describe('armazém do carrinho (RF03, RNF10)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('sem nada guardado, nasce vazio com uma chave nova, criada uma vez só', () => {
    const novaChave = geradorDeChaves(CHAVE, OUTRA_CHAVE);
    const armazem = criarArmazemCarrinho('lanche-do-ze', novaChave);

    expect(armazem.obter()).toEqual(novoCarrinho(CHAVE));
    expect(armazem.obter()).toBe(armazem.obter());
    expect(novaChave).toHaveBeenCalledTimes(1);
  });

  it('a chave não muda ao alterar itens e continua a mesma depois de recarregar a página', () => {
    const armazem = criarArmazemCarrinho('lanche-do-ze', geradorDeChaves(CHAVE));
    armazem.mudar((carrinho) => adicionarLinha(carrinho, refri));
    armazem.mudar((carrinho) => alterarQuantidade(carrinho, 'refri', 4));

    const depoisDeRecarregar = criarArmazemCarrinho('lanche-do-ze', geradorDeChaves(OUTRA_CHAVE)).obter();

    expect(armazem.obter().chaveIdempotencia).toBe(CHAVE);
    expect(depoisDeRecarregar.chaveIdempotencia).toBe(CHAVE);
    expect(depoisDeRecarregar.itens).toEqual([{ ...refri, quantidade: 4 }]);
  });

  it('guarda no aparelho na chave da loja, e cada slug tem o seu carrinho', () => {
    criarArmazemCarrinho('lanche-do-ze', geradorDeChaves(CHAVE)).mudar((carrinho) => adicionarLinha(carrinho, refri));
    const outraLoja = criarArmazemCarrinho('pastel-da-ana', geradorDeChaves(OUTRA_CHAVE));

    expect(JSON.parse(localStorage.getItem('projetolanche:carrinho:lanche-do-ze') ?? '')).toEqual({
      versao: 1,
      chaveIdempotencia: CHAVE,
      itens: [refri],
    });
    expect(outraLoja.obter()).toEqual(novoCarrinho(OUTRA_CHAVE));
  });

  it('avisa quem assinou a cada mudança, até cancelar a assinatura', () => {
    const armazem = criarArmazemCarrinho('lanche-do-ze', geradorDeChaves(CHAVE));
    const ouvinte = vi.fn();
    const cancelar = armazem.assinar(ouvinte);

    armazem.mudar((carrinho) => adicionarLinha(carrinho, refri));
    cancelar();
    armazem.mudar((carrinho) => adicionarLinha(carrinho, linhaDoItem(produtoXBurguer, {}, 'x')));

    expect(ouvinte).toHaveBeenCalledTimes(1);
    expect(armazem.obter().itens).toHaveLength(2);
  });

  it.each([
    ['texto que não é JSON', '{quebrado'],
    ['outra versão', JSON.stringify({ versao: 2, chaveIdempotencia: CHAVE, itens: [] })],
    ['linha fora do formato', JSON.stringify({ versao: 1, chaveIdempotencia: CHAVE, itens: [{ ...refri, quantidade: 0 }] })],
    ['chave que não é UUID', JSON.stringify({ versao: 1, chaveIdempotencia: 'abc', itens: [] })],
  ])('descarta o que está guardado com %s e começa um carrinho novo', (_, guardado) => {
    localStorage.setItem('projetolanche:carrinho:lanche-do-ze', guardado);

    expect(criarArmazemCarrinho('lanche-do-ze', geradorDeChaves(OUTRA_CHAVE)).obter()).toEqual(novoCarrinho(OUTRA_CHAVE));
  });

  it('com o armazenamento do navegador falhando, o carrinho funciona em memória', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    const armazem = criarArmazemCarrinho('lanche-do-ze', geradorDeChaves(CHAVE));

    armazem.mudar((carrinho) => adicionarLinha(carrinho, refri));

    expect(armazem.obter()).toEqual({ versao: 1, chaveIdempotencia: CHAVE, itens: [refri] });
  });
});
