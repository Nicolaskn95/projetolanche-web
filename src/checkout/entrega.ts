/*
 * A entrega no checkout (RF05, RF16, RF11, RF20), em funções puras: Retirada ou Delivery e, no
 * Delivery, o endereço achado pelo CEP. A taxa é sempre a que o servidor devolveu, pela consulta
 * do CEP ou pela lista de bairros atendidos; nunca um valor do aparelho (RF11, RNF08).
 */
import {
  enderecoEntregaEntradaSchema,
  type BairroAtendido,
  type EnderecoCep,
  type EnderecoEntrega,
  type EntregaPedidoEntrada,
  type LojaPublica,
} from '@/contratos';
import { numeroEnderecoGravado } from '@/utilitarios/mascaras';
import { errosDaValidacao, type ErrosFormulario } from '@/utilitarios/erros-formulario';

export type ModoEntrega = LojaPublica['modoEntrega'];

export type TipoEntrega = EntregaPedidoEntrada['tipo'];

/** O que o servidor disse do CEP, já com a lista de bairros quando é preciso escolher. */
export type ResultadoBusca =
  | { readonly situacao: 'atendido'; readonly endereco: EnderecoCep; readonly zona: BairroAtendido }
  | { readonly situacao: 'nao_atendido' }
  | { readonly situacao: 'escolher_bairro'; readonly bairros: readonly BairroAtendido[] };

/** Onde está a busca do endereço pelo CEP. */
export type BuscaEndereco =
  | { readonly etapa: 'sem_cep' }
  | { readonly etapa: 'buscando' }
  | { readonly etapa: 'falha'; readonly mensagem: string }
  | { readonly etapa: 'atendido'; readonly endereco: EnderecoCep; readonly zona: BairroAtendido }
  | { readonly etapa: 'nao_atendido' }
  | { readonly etapa: 'escolher_bairro'; readonly bairros: readonly BairroAtendido[]; readonly bairroId: string | null };

/** O que o cliente completa no endereço (RF16), como digitou. */
export interface CamposEndereco {
  readonly logradouro: string;
  readonly numero: string;
  readonly complemento: string;
  readonly pontoReferencia: string;
}

export const CAMPOS_VAZIOS: CamposEndereco = { logradouro: '', numero: '', complemento: '', pontoReferencia: '' };

/**
 * A entrega sendo escolhida. `origem` é o índice do endereço lembrado no aparelho escolhido,
 * `'outro'` para digitar um CEP, ou `null` enquanto o cliente não escolheu entre os dois.
 */
export interface EstadoEntrega {
  readonly tipo: TipoEntrega | null;
  readonly origem: number | 'outro' | null;
  /** Só os dígitos. */
  readonly cep: string;
  readonly campos: CamposEndereco;
  readonly busca: BuscaEndereco;
}

/** Sem endereço lembrado, o Delivery começa direto pelo CEP. */
export function estadoInicial(enderecosLembrados: number): EstadoEntrega {
  return {
    tipo: null,
    origem: enderecosLembrados > 0 ? null : 'outro',
    cep: '',
    campos: CAMPOS_VAZIOS,
    busca: { etapa: 'sem_cep' },
  };
}

/** O endereço lembrado no formulário, com a busca do CEP dele começando (a taxa vem do servidor). */
export function comEnderecoGuardado(estado: EstadoEntrega, endereco: EnderecoEntrega, indice: number): EstadoEntrega {
  return {
    ...estado,
    origem: indice,
    cep: endereco.cep,
    campos: {
      logradouro: endereco.logradouro,
      numero: numeroEnderecoGravado(endereco.numero),
      complemento: textoDoOpcional(endereco.complemento),
      pontoReferencia: textoDoOpcional(endereco.pontoReferencia),
    },
    busca: { etapa: 'buscando' },
  };
}

/** Outro endereço, digitado do zero: CEP vazio e nada achado ainda. */
export function paraOutroEndereco(estado: EstadoEntrega): EstadoEntrega {
  return { ...estado, origem: 'outro', cep: '', campos: CAMPOS_VAZIOS, busca: { etapa: 'sem_cep' } };
}

/**
 * Se o botão de continuar faz sentido: na Retirada, sem tipo (para dizer que falta escolher) e no
 * Delivery com o bairro já resolvido pelo servidor. Bairro não atendido bloqueia o Delivery (RF20).
 */
export function podeContinuar(estado: EstadoEntrega): boolean {
  return estado.tipo !== 'delivery' || enderecoNaArea(estado.busca);
}

/** O servidor achou o bairro na área de entrega, ou deu a lista para escolher: o cliente completa o endereço. */
export function enderecoNaArea(
  busca: BuscaEndereco,
): busca is Extract<BuscaEndereco, { readonly etapa: 'atendido' | 'escolher_bairro' }> {
  return busca.etapa === 'atendido' || busca.etapa === 'escolher_bairro';
}

/** A rua veio do CEP: o cliente a vê, mas não a muda (R6-14). */
export function ruaDoCep(busca: BuscaEndereco): boolean {
  return busca.etapa === 'atendido' && busca.endereco.logradouro !== null;
}

/**
 * A resposta do servidor no estado. No `atendido`, a rua vem do CEP (a não ser num CEP de cidade,
 * sem rua) e o que o cliente completou fica. No `escolher_bairro` com um endereço lembrado, o
 * bairro dele já vem marcado se estiver na lista com o mesmo texto de cidade e bairro.
 */
export function aplicarBusca(estado: EstadoEntrega, resultado: ResultadoBusca, guardado: EnderecoEntrega | null): EstadoEntrega {
  if (resultado.situacao === 'atendido') {
    const { endereco, zona } = resultado;
    const logradouro = endereco.logradouro === null ? estado.campos.logradouro : endereco.logradouro;
    return { ...estado, campos: { ...estado.campos, logradouro }, busca: { etapa: 'atendido', endereco, zona } };
  }
  if (resultado.situacao === 'nao_atendido') {
    return { ...estado, busca: { etapa: 'nao_atendido' } };
  }
  const marcado = resultado.bairros.find(
    (bairro) => bairro.cidade === guardado?.cidade && bairro.bairro === guardado.bairro,
  );
  return { ...estado, busca: { etapa: 'escolher_bairro', bairros: resultado.bairros, bairroId: marcado === undefined ? null : marcado.id } };
}

/**
 * Depois de reconsultar o CEP com o resumo já mostrado (a taxa mudou, seção 5.6): a resposta nova
 * entra no estado sem apagar o que o cliente digitou nem o bairro que ele escolheu na lista,
 * se o bairro continua nela.
 */
export function aplicarRecarga(estado: EstadoEntrega, resultado: ResultadoBusca): EstadoEntrega {
  if (resultado.situacao !== 'escolher_bairro') {
    return aplicarBusca(estado, resultado, null);
  }
  const anterior = estado.busca.etapa === 'escolher_bairro' ? estado.busca.bairroId : null;
  const mantido = resultado.bairros.some((bairro) => bairro.id === anterior);
  return { ...estado, busca: { etapa: 'escolher_bairro', bairros: resultado.bairros, bairroId: mantido ? anterior : null } };
}

type Lugar = Pick<EnderecoEntrega, 'bairro' | 'cidade' | 'uf'>;

/** Bairro e cidade ainda não definidos: o contrato recusa e diz o que falta. */
const LUGAR_VAZIO: Lugar = { bairro: '', cidade: '', uf: null };

/** Sem bairro definido o contrato recusa; a taxa não chega a ser usada. */
const SEM_LUGAR = { lugar: LUGAR_VAZIO, taxa: 0 };

/** O bairro do endereço, com a cidade, a UF e a taxa, se o servidor já disse qual é. */
export function lugarDaBusca(busca: BuscaEndereco): { readonly lugar: Lugar; readonly taxa: number } | null {
  if (busca.etapa === 'atendido') {
    const { bairro, cidade, uf } = busca.endereco;
    return { lugar: { bairro, cidade, uf }, taxa: busca.zona.taxa };
  }
  if (busca.etapa !== 'escolher_bairro') {
    return null;
  }
  const escolhido = busca.bairros.find((bairro) => bairro.id === busca.bairroId);
  return escolhido === undefined
    ? null
    : { lugar: { bairro: escolhido.bairro, cidade: escolhido.cidade, uf: null }, taxa: escolhido.taxa };
}

/**
 * A taxa para o total estimado (RF05): zero na Retirada e enquanto não há tipo; no Delivery, a do
 * servidor, ou `null` enquanto ele não disse.
 */
export function taxaDaEntrega(estado: EstadoEntrega): number | null {
  if (estado.tipo !== 'delivery') {
    return 0;
  }
  return lugarDaBusca(estado.busca)?.taxa ?? null;
}

export function textoDoOpcional(valor: string | null): string {
  return valor === null ? '' : valor;
}

function textoOuNulo(texto: string): string | null {
  return texto.trim() === '' ? null : texto;
}

export type EntregaValidada =
  | { readonly sucesso: true; readonly entrega: EntregaPedidoEntrada }
  | { readonly sucesso: false; readonly erros: ErrosFormulario };

const SEM_TIPO: EntregaValidada = {
  sucesso: false,
  erros: { campos: { tipo: 'Escolha entre retirar na loja e receber em casa.' } },
};

/** A entrega como o pedido a recebe, validada pelo contrato, ou o que falta por campo. */
export function entregaEscolhida(estado: EstadoEntrega): EntregaValidada {
  if (estado.tipo === null) {
    return SEM_TIPO;
  }
  if (estado.tipo === 'retirada') {
    return { sucesso: true, entrega: { tipo: 'retirada' } };
  }
  const achado = lugarDaBusca(estado.busca);
  const definido = achado === null ? SEM_LUGAR : achado;
  const resultado = enderecoEntregaEntradaSchema.safeParse({
    cep: estado.cep,
    logradouro: estado.campos.logradouro,
    numero: estado.campos.numero,
    complemento: textoOuNulo(estado.campos.complemento),
    pontoReferencia: textoOuNulo(estado.campos.pontoReferencia),
    ...definido.lugar,
  });
  return resultado.success
    ? { sucesso: true, entrega: { tipo: 'delivery', endereco: resultado.data, taxaEsperada: definido.taxa } }
    : { sucesso: false, erros: errosDaValidacao(resultado.error) };
}

/**
 * A taxa mostrada no resumo: a da consulta do CEP no modo bairro, a da faixa do pino confirmado no modo raio
 * (`taxaDoRaio`), ou `null` enquanto o servidor não disse (RF05). Zero fora do Delivery.
 */
export function taxaDoResumo(estado: EstadoEntrega, modoEntrega: ModoEntrega, taxaDoRaio: number | null): number | null {
  if (estado.tipo !== 'delivery') {
    return 0;
  }
  return modoEntrega === 'raio' ? taxaDoRaio : taxaDaEntrega(estado);
}

/**
 * O que o pedido leva da entrega concluída: no Delivery, a `taxaEsperada` é sempre a que o resumo
 * mostra agora (p23, S6-13), mesmo depois de o servidor avisar que a taxa mudou e o checkout reler
 * a consulta. Sem taxa conhecida, ou concluída no outro modo de entrega (S6-14: com `pontoEntrega` só
 * vale no modo raio), o Delivery concluído não vale e o cliente refaz o endereço.
 */
export function entregaVigente(
  concluida: EntregaPedidoEntrada | null,
  estado: EstadoEntrega,
  modoEntrega: ModoEntrega,
  taxaDoRaio: number | null,
): EntregaPedidoEntrada | null {
  if (concluida === null || concluida.tipo === 'retirada') {
    return concluida;
  }
  const taxa = taxaDoResumo(estado, modoEntrega, taxaDoRaio);
  const modoCerto = (concluida.pontoEntrega != null) === (modoEntrega === 'raio');
  return modoCerto && taxa !== null ? { ...concluida, taxaEsperada: taxa } : null;
}
