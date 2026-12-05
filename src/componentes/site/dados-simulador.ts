import { type CorHex, corHexSchema, type EstiloCabecalho, type PadraoFundo } from '@/contratos';

export type CorPreviaId = 'cobalto' | 'coral' | 'terracota' | 'indigo' | 'pessego';

export interface OpcaoCorPrevia {
  readonly id: CorPreviaId;
  readonly rotulo: string;
  readonly classeCss: string;
}

export const CORES_PREVIA: readonly OpcaoCorPrevia[] = [
  { id: 'cobalto', rotulo: 'Azul Cobalto', classeCss: 'previa-cor-cobalto' },
  { id: 'coral', rotulo: 'Rosa Coral', classeCss: 'previa-cor-coral' },
  { id: 'terracota', rotulo: 'Terracota', classeCss: 'previa-cor-terracota' },
  { id: 'indigo', rotulo: 'Índigo', classeCss: 'previa-cor-indigo' },
  { id: 'pessego', rotulo: 'Laranja Pêssego', classeCss: 'previa-cor-pessego' },
] as const;

export const CLASSE_POR_COR: Record<CorPreviaId, string> = {
  cobalto: 'previa-cor-cobalto',
  coral: 'previa-cor-coral',
  terracota: 'previa-cor-terracota',
  indigo: 'previa-cor-indigo',
  pessego: 'previa-cor-pessego',
};

export const TEMPOS_ENTREGA = [30, 45, 60] as const;

export const MINIMOS_PEDIDO = [0, 2000, 3000] as const;

export interface ItemSimulador {
  readonly id: string;
  readonly nome: string;
  readonly descricao: string;
  readonly precoCentavos: number;
}

export const ITENS_SIMULADOR: readonly ItemSimulador[] = [
  {
    id: 'x-bacon',
    nome: 'X-Bacon da casa',
    descricao: 'Pão brioche, hambúrguer 150g, bacon crocante e queijo.',
    precoCentavos: 2890,
  },
  {
    id: 'batata-cheddar',
    nome: 'Batata com cheddar',
    descricao: 'Porção individual com cheddar cremoso e farofa de bacon.',
    precoCentavos: 1800,
  },
  {
    id: 'refrigerante',
    nome: 'Refrigerante lata',
    descricao: 'Gelado 350 ml.',
    precoCentavos: 700,
  },
] as const;

export const ID_ITEM_ESGOTAVEL = 'batata-cheddar';

export interface ConfiguracaoCardapioPrevia {
  readonly nome: string;
  readonly corId: CorPreviaId;
  readonly corCustomizada: CorHex | null;
  readonly aberta: boolean;
  readonly tempoEntregaMinutos: number;
  readonly pedidoMinimoCentavos: number;
  readonly itemEsgotado: boolean;
  /** RF35: padrão decorativo do fundo, igual ao que o lojista escolhe no painel. */
  readonly padraoFundo: PadraoFundo;
  /** RF36: estilo do cabeçalho. Sem foto de capa no simulador: a capa usa só a cor da marca. */
  readonly estiloCabecalho: EstiloCabecalho;
}

export const CONFIGURACAO_INICIAL: ConfiguracaoCardapioPrevia = {
  nome: 'Lanche do Zé',
  corId: 'cobalto',
  corCustomizada: null,
  aberta: true,
  tempoEntregaMinutos: 45,
  pedidoMinimoCentavos: 2000,
  itemEsgotado: false,
  padraoFundo: 'nenhum',
  estiloCabecalho: 'toldo',
};

/** Converte o nome digitado no simulador em slug de URL para prévia. */
export function gerarSlugPrevia(nome: string): string {
  const limpo = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '');
  return limpo || 'sua-loja';
}

/** Nome exibido no cabeçalho da prévia, com padrão quando o campo está em branco. */
export function nomeExibidoPrevia(nome: string): string {
  return nome.trim() || 'Sua Lanchonete';
}

/** Aplica uma cor hexadecimal válida na configuração do simulador; ignora valores inválidos. */
export function aplicarCorCustomizada(
  config: ConfiguracaoCardapioPrevia,
  valor: string,
): ConfiguracaoCardapioPrevia {
  const resultado = corHexSchema.safeParse(valor);
  return resultado.success ? { ...config, corCustomizada: resultado.data } : config;
}
