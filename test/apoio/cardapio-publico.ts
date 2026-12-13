import type { CardapioPublico, GrupoOpcoesPublico, ProdutoPublico } from '@/contratos';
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

/** Pão obrigatório (escolha 1), com uma opção esgotada. */
export const grupoPao: GrupoOpcoesPublico = {
  id: '65f1a2b3c4d5e6f708192c11',
  nome: 'Pão',
  minimo: 1,
  maximo: 1,
  opcoes: [
    { id: '65f1a2b3c4d5e6f708192d11', nome: 'Brioche', precoAdicional: 0, esgotada: false },
    { id: '65f1a2b3c4d5e6f708192d12', nome: 'Australiano', precoAdicional: 200, esgotada: false },
    { id: '65f1a2b3c4d5e6f708192d13', nome: 'Sem glúten', precoAdicional: 300, esgotada: true },
  ],
};

/** Adicionais opcionais, até 2, com uma opção esgotada. */
export const grupoAdicionais: GrupoOpcoesPublico = {
  id: '65f1a2b3c4d5e6f708192c12',
  nome: 'Adicionais',
  minimo: 0,
  maximo: 2,
  opcoes: [
    { id: '65f1a2b3c4d5e6f708192d21', nome: 'Bacon', precoAdicional: 400, esgotada: false },
    { id: '65f1a2b3c4d5e6f708192d22', nome: 'Ovo', precoAdicional: 250, esgotada: false },
    { id: '65f1a2b3c4d5e6f708192d23', nome: 'Cheddar', precoAdicional: 300, esgotada: false },
    { id: '65f1a2b3c4d5e6f708192d24', nome: 'Picles', precoAdicional: 150, esgotada: true },
  ],
};

/** Molhos: de 2 a 3 escolhas. */
export const grupoMolhos: GrupoOpcoesPublico = {
  id: '65f1a2b3c4d5e6f708192c13',
  nome: 'Molhos',
  minimo: 2,
  maximo: 3,
  opcoes: [
    { id: '65f1a2b3c4d5e6f708192d31', nome: 'Maionese verde', precoAdicional: 0, esgotada: false },
    { id: '65f1a2b3c4d5e6f708192d32', nome: 'Barbecue', precoAdicional: 0, esgotada: false },
    { id: '65f1a2b3c4d5e6f708192d33', nome: 'Mostarda e mel', precoAdicional: 100, esgotada: false },
  ],
};

/** Embalagem opcional de uma escolha só: marcar outra troca a escolha. */
export const grupoEmbalagem: GrupoOpcoesPublico = {
  id: '65f1a2b3c4d5e6f708192c14',
  nome: 'Embalagem',
  minimo: 0,
  maximo: 1,
  opcoes: [
    { id: '65f1a2b3c4d5e6f708192d41', nome: 'Caixa', precoAdicional: 100, esgotada: false },
    { id: '65f1a2b3c4d5e6f708192d42', nome: 'Papel', precoAdicional: 0, esgotada: false },
  ],
};

/** Produto montável com pão obrigatório e adicionais opcionais. */
export const produtoMonteSeuLanche: ProdutoPublico = {
  id: '65f1a2b3c4d5e6f708192b04',
  nome: 'Monte seu lanche',
  descricao: 'Hambúrguer de 150 g com o pão e os adicionais que você escolher.',
  fotoUrl: `${URL_IMAGENS}/produtos/monte-seu-lanche.webp`,
  preco: 2200,
  esgotado: false,
  gruposOpcoes: [grupoPao, grupoAdicionais],
};

/** Disponível, mas o grupo obrigatório não tem opções suficientes (dúvida 2). */
export const produtoAcaiSemFrutas: ProdutoPublico = {
  id: '65f1a2b3c4d5e6f708192b05',
  nome: 'Açaí com frutas',
  descricao: '',
  fotoUrl: null,
  preco: 1800,
  esgotado: false,
  gruposOpcoes: [
    {
      id: '65f1a2b3c4d5e6f708192c15',
      nome: 'Frutas',
      minimo: 2,
      maximo: 3,
      opcoes: [
        { id: '65f1a2b3c4d5e6f708192d51', nome: 'Banana', precoAdicional: 0, esgotada: false },
        { id: '65f1a2b3c4d5e6f708192d52', nome: 'Morango', precoAdicional: 0, esgotada: true },
      ],
    },
  ],
};

/** Loja aberta e recebendo pedidos, com logo, duas categorias e um produto esgotado. */
export const cardapioLancheDoZe: CardapioPublico = {
  loja: {
    nome: 'Lanche do Zé',
    slug: 'lanche-do-ze',
    logoUrl: `${URL_IMAGENS}/logo.webp`,
    corPrincipal: '#1D4ED8',
    padraoFundo: 'nenhum',
    estiloCabecalho: 'toldo',
    capaUrl: null,
    telefone: '11987654321',
    endereco: {
      cep: '01310100',
      logradouro: 'Avenida Paulista',
      numero: '1000',
      complemento: null,
      bairro: 'Bela Vista',
      cidade: 'São Paulo',
      uf: 'SP',
    },
    horarios: { ...semanaFechada(), sexta: [{ abertura: '18:00', fechamento: '02:00' }] },
    aberta: true,
    recebendoPedidos: true,
    motivoIndisponibilidade: null,
    proximaAberturaEm: null,
    pedidoMinimo: 2000,
    tempoEstimadoEntregaMinutos: 45,
    tempoEstimadoRetiradaMinutos: 20,
    pixDisponivel: false,
    pixExigeCpf: false,
    whatsappConectado: true,
    modoEntrega: 'bairro',
  },
  categorias: [
    { id: '65f1a2b3c4d5e6f708192a01', nome: 'Lanches', produtos: [produtoXBurguer, produtoXBacon] },
    { id: '65f1a2b3c4d5e6f708192a02', nome: 'Bebidas', produtos: [produtoRefrigerante] },
  ],
};

/**
 * A mesma loja fora do horário (abre na sexta às 18:00, horário de Brasília), sem logo e com
 * cor clara (texto preto sobre ela).
 */
export const cardapioFechadoSemLogo: CardapioPublico = {
  ...cardapioLancheDoZe,
  loja: {
    ...cardapioLancheDoZe.loja,
    logoUrl: null,
    corPrincipal: '#FACC15',
    padraoFundo: 'nenhum',
    estiloCabecalho: 'toldo',
    capaUrl: null,
    aberta: false,
    recebendoPedidos: false,
    motivoIndisponibilidade: 'fechada',
    proximaAberturaEm: '2026-11-20T21:00:00.000Z',
  },
};

/** Loja sem nenhuma categoria publicada. */
export const cardapioSemCategorias: CardapioPublico = { ...cardapioLancheDoZe, categorias: [] };

export const erroLojaNaoEncontrada = {
  codigo: 'LOJA_NAO_ENCONTRADA',
  mensagem: 'Loja não encontrada.',
  detalhes: [],
} as const;
