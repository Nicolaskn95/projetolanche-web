/*
 * A entrega por raio no checkout (RF05, RF16, RF20; p2, p4, p5, p6, p9, p13, p19, p22; S6-7), em funções puras:
 * o endereço em texto (para o entregador), o pino que o cliente confirma no mapa e a taxa da faixa, sempre a que
 * o servidor devolveu (RNF08). Nada daqui guarda taxa no aparelho (p13); coordenadas só vão no corpo (S6-6).
 */
import {
  enderecoEntregaEntradaSchema,
  localizarEnderecoEntregaEntradaSchema,
  type CalculoEntregaRaio,
  type Coordenadas,
  type ConsultaCepRaio,
  type EnderecoPorLocalizacao,
  type EntregaPedidoEntrada,
  type LocalizacaoEntrega,
  type Uf,
} from '@/contratos';
import { errosDaValidacao, type ErrosFormulario } from '@/utilitarios/erros-formulario';

import { CAMPOS_VAZIOS, lugarDaBusca, textoDoOpcional, type CamposEndereco, type EstadoEntrega } from './entrega';
import type { EnderecoLembrado } from './registro-cliente';

/** Bairro, cidade e UF: no modo raio o cliente os confere ou digita (p2, S6-7). */
export interface LugarRaio {
  readonly bairro: string;
  readonly cidade: string;
  readonly uf: Uf | '';
}

export const LUGAR_VAZIO_RAIO: LugarRaio = { bairro: '', cidade: '', uf: '' };

/** De onde veio o pino: decide o aviso sobre o mapa. `guardado` já vem confirmado (p13). */
export type OrigemPino = 'encontrado' | 'aproximado' | 'aparelho' | 'guardado' | 'movido';

export interface PinoEntrega {
  readonly coordenadas: Coordenadas;
  readonly origem: OrigemPino;
}

/** Para onde o mapa olha: muda ao localizar, e não ao arrastar o pino. */
export interface VistaMapa {
  readonly centro: Coordenadas;
  readonly zoom: number;
}

/** Onde está a taxa: `nenhum` é o pino ainda sem "Confirmar local". */
export type CalculoRaio =
  | { readonly etapa: 'nenhum' }
  | { readonly etapa: 'calculando' }
  | { readonly etapa: 'falha'; readonly mensagem: string }
  | { readonly etapa: 'atendido'; readonly taxa: number }
  | { readonly etapa: 'fora_do_raio'; readonly mensagem: string };

/** O que o servidor está fazendo por quem preenche o endereço. */
export type Trabalho = 'ocioso' | 'cep' | 'localizando' | 'localizacao';

export interface EstadoRaio {
  /** O índice do endereço lembrado escolhido, `'outro'` para digitar, ou `null` antes de escolher. */
  readonly origem: number | 'outro' | null;
  /** Só os dígitos. */
  readonly cep: string;
  readonly campos: CamposEndereco;
  readonly lugar: LugarRaio;
  readonly pino: PinoEntrega | null;
  readonly vista: VistaMapa | null;
  readonly calculo: CalculoRaio;
  readonly trabalho: Trabalho;
  /** Aviso curto sobre o preenchimento (CEP, localização do aparelho, localizar no mapa). */
  readonly aviso: string | null;
}

export const MENSAGEM_FORA_DO_RAIO = 'Esta loja não entrega neste local.';

export const ZOOM_PERTO = 17;
export const ZOOM_REGIAO = 14;

export function estadoRaioInicial(enderecosLembrados: number): EstadoRaio {
  return {
    origem: enderecosLembrados > 0 ? null : 'outro',
    cep: '',
    campos: CAMPOS_VAZIOS,
    lugar: LUGAR_VAZIO_RAIO,
    pino: null,
    vista: null,
    calculo: { etapa: 'nenhum' },
    trabalho: 'ocioso',
    aviso: null,
  };
}

/** Endereço novo, do zero: texto vazio, sem pino e sem taxa. */
export function paraOutroEnderecoRaio(): EstadoRaio {
  return estadoRaioInicial(0);
}

/**
 * O texto que o cliente já digitou no modo bairro segue para o modo raio (S6-14), com o bairro e a cidade que o
 * servidor achou pelo CEP; sem pino e sem taxa.
 */
export function semearDoBairro(estado: EstadoRaio, de: EstadoEntrega): EstadoRaio {
  const achado = lugarDaBusca(de.busca);
  const { bairro, cidade, uf } = achado === null ? LUGAR_VAZIO_BAIRRO : achado.lugar;
  return { ...estado, origem: 'outro', cep: de.cep, campos: de.campos, lugar: { bairro, cidade, uf: ufDoTexto(uf) } };
}

const LUGAR_VAZIO_BAIRRO = { bairro: '', cidade: '', uf: null };

function ufDoTexto(uf: string | null): Uf | '' {
  return uf === null ? '' : (uf as Uf);
}

/**
 * Um endereço lembrado vira o formulário. Com ponto guardado, o pino abre nele já confirmado e a taxa vai ser
 * recalculada (`calculando`, p13); sem ponto (de loja no modo bairro) é endereço novo: pede o pino.
 */
export function comEnderecoLembrado(estado: EstadoRaio, endereco: EnderecoLembrado, indice: number): EstadoRaio {
  const ponto = endereco.pontoEntrega;
  const base: EstadoRaio = {
    ...estado,
    origem: indice,
    cep: endereco.cep,
    campos: {
      logradouro: endereco.logradouro,
      numero: endereco.numero,
      complemento: textoDoOpcional(endereco.complemento),
      pontoReferencia: textoDoOpcional(endereco.pontoReferencia),
    },
    lugar: { bairro: endereco.bairro, cidade: endereco.cidade, uf: ufDoTexto(endereco.uf) },
    aviso: null,
    trabalho: 'ocioso',
  };
  if (ponto === undefined) {
    return { ...base, pino: null, vista: null, calculo: { etapa: 'nenhum' } };
  }
  return {
    ...base,
    pino: { coordenadas: ponto, origem: 'guardado' },
    vista: { centro: ponto, zoom: ZOOM_PERTO },
    calculo: { etapa: 'calculando' },
  };
}

const AVISO_CEP_NAO_ENCONTRADO = 'Não achamos este CEP. Digite o endereço.';
const AVISO_CEP_INDISPONIVEL = 'Não conseguimos consultar o CEP agora. Digite o endereço.';

/** O que o CEP preencheu: só o que o serviço trouxe; o resto, o cliente digita (p2, S6-7). */
export function aplicarCepRaio(estado: EstadoRaio, consulta: ConsultaCepRaio): EstadoRaio {
  if (consulta.situacao !== 'encontrado') {
    return { ...estado, trabalho: 'ocioso', aviso: consulta.situacao === 'nao_encontrado' ? AVISO_CEP_NAO_ENCONTRADO : AVISO_CEP_INDISPONIVEL };
  }
  const { logradouro, bairro, cidade, uf } = consulta.endereco;
  return {
    ...estado,
    trabalho: 'ocioso',
    aviso: null,
    campos: { ...estado.campos, logradouro: logradouro || estado.campos.logradouro },
    lugar: { bairro: bairro || estado.lugar.bairro, cidade, uf },
  };
}

const AVISO_ACHADO = 'Confira se o pino está no local da entrega.';
const AVISO_APROXIMADO = 'Não achamos o endereço exato no mapa. Toque no local da entrega ou arraste o pino até ele.';

/** Aviso sobre o mapa enquanto o local não foi confirmado; confirmado, some. */
export function avisoDoMapa(estado: EstadoRaio): string | undefined {
  if (estado.pino === null || estado.calculo.etapa !== 'nenhum') {
    return undefined;
  }
  return estado.pino.origem === 'aproximado' ? AVISO_APROXIMADO : AVISO_ACHADO;
}

/**
 * O local só se confirma com um pino que aponta para ele: o `aproximado` abre na região (ou na própria loja, com o
 * serviço de mapas fora do ar) e o cliente precisa levá-lo antes (p6).
 */
export function podeConfirmarLocal({ pino }: EstadoRaio): boolean {
  return pino !== null && pino.origem !== 'aproximado';
}

/** O pino abre onde o servidor localizou o endereço (p6); a taxa anterior deixa de valer. */
export function aplicarLocalizacao(estado: EstadoRaio, localizacao: LocalizacaoEntrega): EstadoRaio {
  const { situacao, coordenadas } = localizacao;
  return {
    ...estado,
    trabalho: 'ocioso',
    aviso: null,
    pino: { coordenadas, origem: situacao },
    vista: { centro: coordenadas, zoom: situacao === 'encontrado' ? ZOOM_PERTO : ZOOM_REGIAO },
    calculo: { etapa: 'nenhum' },
  };
}

/** O cliente soltou o pino em outro lugar: a taxa só volta com um novo "Confirmar local" (p6). */
export function comPinoMovido(estado: EstadoRaio, coordenadas: Coordenadas): EstadoRaio {
  return { ...estado, pino: { coordenadas, origem: 'movido' }, calculo: { etapa: 'nenhum' } };
}

/** Partes do texto que dizem onde é a entrega; complemento e referência não mudam o local. */
const CAMPOS_DO_LOCAL: readonly (keyof CamposEndereco)[] = ['logradouro', 'numero'];

export function mudaOLocal(nome: keyof CamposEndereco): boolean {
  return CAMPOS_DO_LOCAL.includes(nome);
}

/**
 * O cliente mudou o endereço em texto: o local confirmado era de outro endereço, então a taxa deixa de valer. O
 * pino fica onde está, esperando novo "Confirmar local" ou "Localizar no mapa" (S6-7).
 */
export function semLocalConfirmado(estado: EstadoRaio): EstadoRaio {
  return { ...estado, calculo: { etapa: 'nenhum' }, trabalho: estado.trabalho === 'localizando' ? 'ocioso' : estado.trabalho };
}

/** Outro CEP é outro lugar: o pino sai até localizar de novo (S6-7), menos o do aparelho, que não veio do texto (p5). */
export function comOutroCep(estado: EstadoRaio, cep: string): EstadoRaio {
  const semConfirmar: EstadoRaio = { ...semLocalConfirmado(estado), origem: 'outro', cep, aviso: null };
  return estado.pino?.origem === 'aparelho' ? semConfirmar : { ...semConfirmar, pino: null, vista: null };
}

/** O pino nas coordenadas do aparelho (p5): nunca vem confirmado. */
export function comPosicaoDoAparelho(estado: EstadoRaio, coordenadas: Coordenadas): EstadoRaio {
  return {
    ...estado,
    origem: 'outro',
    pino: { coordenadas, origem: 'aparelho' },
    vista: { centro: coordenadas, zoom: ZOOM_PERTO },
    calculo: { etapa: 'nenhum' },
    trabalho: 'localizacao',
    aviso: null,
  };
}

export const AVISO_SEM_LOCALIZACAO = 'Não conseguimos pegar a localização do aparelho. Digite o CEP para continuar.';
const AVISO_SEM_ENDERECO_NO_PONTO = 'Não achamos o endereço deste ponto. Digite o endereço.';

/** O endereço achado para o aparelho preenche só o que veio (p5); o pino fica onde está. */
export function aplicarEnderecoDoAparelho(estado: EstadoRaio, achado: EnderecoPorLocalizacao): EstadoRaio {
  if (achado.situacao === 'nao_encontrado') {
    return { ...estado, trabalho: 'ocioso', aviso: AVISO_SEM_ENDERECO_NO_PONTO };
  }
  const { cep, logradouro, numero, bairro, cidade, uf } = achado.endereco;
  return {
    ...estado,
    trabalho: 'ocioso',
    aviso: null,
    cep: cep || estado.cep,
    campos: { ...estado.campos, logradouro: logradouro || estado.campos.logradouro, numero: numero || estado.campos.numero },
    lugar: { bairro: bairro || estado.lugar.bairro, cidade: cidade || estado.lugar.cidade, uf: uf || estado.lugar.uf },
  };
}

/** O resultado do cálculo no estado: `atendido` com a taxa da faixa, ou `fora_do_raio` (p22). */
export function aplicarCalculo(estado: EstadoRaio, calculo: CalculoEntregaRaio): EstadoRaio {
  return {
    ...estado,
    calculo: calculo.situacao === 'atendido' ? { etapa: 'atendido', taxa: calculo.taxa } : foraDoRaio(MENSAGEM_FORA_DO_RAIO),
  };
}

/** O servidor recusou o pedido por estar fora do raio (ENDERECO_FORA_DO_RAIO): só a Retirada fica, com o aviso. */
export function foraDoRaio(mensagem: string): CalculoRaio {
  return { etapa: 'fora_do_raio', mensagem };
}

/** A taxa mostrada no resumo: a da faixa, ou `null` enquanto não há (RF05). */
export function taxaDoRaio(estado: EstadoRaio): number | null {
  return estado.calculo.etapa === 'atendido' ? estado.calculo.taxa : null;
}

/** Os seis campos do texto estão preenchidos de modo que o servidor tente localizar? */
export function enderecoParaLocalizar(estado: EstadoRaio) {
  const resultado = localizarEnderecoEntregaEntradaSchema.safeParse({ endereco: enderecoEmTexto(estado) });
  return resultado.success ? resultado.data.endereco : null;
}

function textoOuNulo(texto: string): string | null {
  return texto.trim() === '' ? null : texto;
}

function enderecoEmTexto({ cep, campos, lugar }: EstadoRaio) {
  return {
    cep,
    logradouro: campos.logradouro,
    numero: campos.numero,
    complemento: textoOuNulo(campos.complemento),
    pontoReferencia: textoOuNulo(campos.pontoReferencia),
    bairro: lugar.bairro,
    cidade: lugar.cidade,
    uf: lugar.uf === '' ? null : lugar.uf,
  };
}

export type EntregaRaioValidada =
  | { readonly sucesso: true; readonly entrega: EntregaPedidoEntrada }
  | { readonly sucesso: false; readonly erros: ErrosFormulario };

const SEM_LOCAL_CONFIRMADO: EntregaRaioValidada = {
  sucesso: false,
  erros: { campos: {}, geral: 'Confirme o local da entrega no mapa.' },
};

/**
 * A entrega como o pedido a recebe: o endereço em texto validado pelo contrato, o pino confirmado e a taxa da
 * faixa (`taxaEsperada`, p19, p23). Sem local confirmado com taxa, não há entrega (p6).
 */
export function entregaRaioEscolhida(estado: EstadoRaio): EntregaRaioValidada {
  if (estado.pino === null || estado.calculo.etapa !== 'atendido') {
    return SEM_LOCAL_CONFIRMADO;
  }
  const resultado = enderecoEntregaEntradaSchema.safeParse(enderecoEmTexto(estado));
  return resultado.success
    ? {
        sucesso: true,
        entrega: {
          tipo: 'delivery',
          endereco: resultado.data,
          pontoEntrega: estado.pino.coordenadas,
          taxaEsperada: estado.calculo.taxa,
        },
      }
    : { sucesso: false, erros: errosDaValidacao(resultado.error) };
}

/** O que o mapa mostra: o pino e para onde olhar; sem os dois, ainda não há o que desenhar. */
export function localNoMapa(estado: EstadoRaio): { readonly pino: PinoEntrega; readonly vista: VistaMapa } | null {
  return estado.pino === null || estado.vista === null ? null : { pino: estado.pino, vista: estado.vista };
}
