import type { CardapioPainel, Categoria } from '@/contratos';

/** Categorias no formato de `categoriaSchema`, na ordem do cardápio; "Porções" está pausada. */
export const categoriaLanches: Categoria = {
  id: '65f1a2b3c4d5e6f708192b01',
  nome: 'Lanches',
  ordem: 0,
  ativa: true,
};

export const categoriaPorcoes: Categoria = {
  id: '65f1a2b3c4d5e6f708192b02',
  nome: 'Porções',
  ordem: 1,
  ativa: false,
};

export const categoriaBebidas: Categoria = {
  id: '65f1a2b3c4d5e6f708192b03',
  nome: 'Bebidas',
  ordem: 2,
  ativa: true,
};

/** Cardápio de uma loja que ainda não criou nada. */
export const cardapioVazio: CardapioPainel = { categorias: [], produtos: [], gruposOpcoes: [] };

/** Cardápio no formato de `cardapioPainelSchema`, com produto e grupo de opções. */
export const cardapioPreenchido: CardapioPainel = {
  categorias: [categoriaLanches, categoriaPorcoes, categoriaBebidas],
  produtos: [
    {
      id: '65f1a2b3c4d5e6f708192c01',
      categoriaId: categoriaLanches.id,
      nome: 'X-Salada',
      descricao: 'Pão, hambúrguer, queijo, alface e tomate.',
      fotoUrl: null,
      preco: 2500,
      esgotado: false,
      ordem: 0,
      gruposOpcoesIds: ['65f1a2b3c4d5e6f708192d01'],
    },
  ],
  gruposOpcoes: [
    {
      id: '65f1a2b3c4d5e6f708192d01',
      nome: 'Adicionais',
      minimo: 0,
      maximo: 3,
      opcoes: [{ id: '65f1a2b3c4d5e6f708192e01', nome: 'Bacon', precoAdicional: 400, esgotada: false }],
      quantidadeProdutos: 1,
    },
  ],
};
