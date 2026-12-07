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
} from '@/contratos';
import { numeroEnderecoGravado } from '@/utilitarios/mascaras';
import { errosDaValidacao, type ErrosFormulario } from '@/utilitarios/erros-formulario';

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

type Lugar = Pick<EnderecoEntrega, 'bairro' | 'cidade' | 'uf'>;

/** Bairro e cidade ainda não definidos: o contrato recusa e diz o que falta. */
const LUGAR_VAZIO: Lugar = { bairro: '', cidade: '', uf: null };

/** O bairro do endereço, com a cidade, a UF e a taxa, se o servidor já disse qual é. */
function lugarDaBusca(busca: BuscaEndereco): { readonly lugar: Lugar; readonly taxa: number } | null {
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

function textoDoOpcional(valor: string | null): string {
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
  const definido = lugarDaBusca(estado.busca);
  const resultado = enderecoEntregaEntradaSchema.safeParse({
    cep: estado.cep,
    logradouro: estado.campos.logradouro,
    numero: estado.campos.numero,
    complemento: textoOuNulo(estado.campos.complemento),
    pontoReferencia: textoOuNulo(estado.campos.pontoReferencia),
    ...(definido === null ? LUGAR_VAZIO : definido.lugar),
  });
  return resultado.success
    ? { sucesso: true, entrega: { tipo: 'delivery', endereco: resultado.data } }
    : { sucesso: false, erros: errosDaValidacao(resultado.error) };
}
