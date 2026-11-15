import type { CardapioPublico, ProdutoPublico } from '@/contratos';
import { semanaFechada } from '@/utilitarios/horario';

/*
 * Dados simulados no formato de `rotaObterCardapioPublico` (cardapioPublicoSchema).
 */

const URL_IMAGENS = 'http://localhost:9000/projetolanche/lojas/65f1a2b3c4d5e6f708192a3c';

export const produtoXBurguer: ProdutoPublico = {
  id: '65f1a2b3c4d5e6f708192b01',
  nome: 'X-Burguer',
  descricao: 'Pão de brioche, hambúrguer de 150 g, queijo prato e maionese da casa.',
  fotoUrl: `${URL_IMAGENS}/produtos/x-burguer.webp`,
  preco: 2490,
  esgotado: false,
  gruposOpcoes: [
    {
      id: '65f1a2b3c4d5e6f708192c01',
      nome: 'Ponto da carne',
      minimo: 1,
      maximo: 1,
      opcoes: [
        { id: '65f1a2b3c4d5e6f708192d01', nome: 'Ao ponto', precoAdicional: 0, esgotada: false },
        { id: '65f1a2b3c4d5e6f708192d02', nome: 'Bem passado', precoAdicional: 0, esgotada: false },
      ],
    },
  ],
};

export const produtoXBacon: ProdutoPublico = {
  id: '65f1a2b3c4d5e6f708192b02',
  nome: 'X-Bacon',
  descricao: 'Hambúrguer, bacon crocante e cheddar.',
  fotoUrl: `${URL_IMAGENS}/produtos/x-bacon.webp`,
  preco: 2890,
  esgotado: true,
  gruposOpcoes: [],
};

export const produtoRefrigerante: ProdutoPublico = {
  id: '65f1a2b3c4d5e6f708192b03',
  nome: 'Refrigerante lata',
  descricao: '',
  fotoUrl: null,
  preco: 600,
  esgotado: false,
  gruposOpcoes: [],
};

/** Loja aberta, com logo, duas categorias e um produto esgotado. */
export const cardapioLancheDoZe: CardapioPublico = {
  loja: {
    nome: 'Lanche do Zé',
    slug: 'lanche-do-ze',
    logoUrl: `${URL_IMAGENS}/logo.webp`,
    corPrincipal: '#1D4ED8',
    telefone: '11987654321',
    endereco: null,
    horarios: { ...semanaFechada(), sexta: [{ abertura: '18:00', fechamento: '02:00' }] },
    aberta: true,
  },
  categorias: [
    { id: '65f1a2b3c4d5e6f708192a01', nome: 'Lanches', produtos: [produtoXBurguer, produtoXBacon] },
    { id: '65f1a2b3c4d5e6f708192a02', nome: 'Bebidas', produtos: [produtoRefrigerante] },
  ],
};

/** A mesma loja fora do horário, sem logo e com cor clara (texto preto sobre ela). */
export const cardapioFechadoSemLogo: CardapioPublico = {
  ...cardapioLancheDoZe,
  loja: { ...cardapioLancheDoZe.loja, logoUrl: null, corPrincipal: '#FACC15', aberta: false },
};

/** Loja sem nenhuma categoria publicada. */
export const cardapioSemCategorias: CardapioPublico = { ...cardapioLancheDoZe, categorias: [] };

export const erroLojaNaoEncontrada = {
  codigo: 'LOJA_NAO_ENCONTRADA',
  mensagem: 'Loja não encontrada.',
  detalhes: [],
} as const;
