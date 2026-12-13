/*
 * A entrega por raio no checkout (RF05, RF16, RF20; p2, p4, p5, p6, p9, p13, p19, p22; S6-7), em funções puras:
 * o endereço em texto (para o entregador), o ponto dele (só conferido no mapa quando impreciso, R6-9) e a taxa da faixa, sempre a que
 * o servidor devolveu (RNF08). Nada daqui guarda taxa no aparelho (p13); coordenadas só vão no corpo (S6-6).
 */
import {
  enderecoEntregaEntradaSchema,
  localizarEnderecoEntregaEntradaSchema,
  type CalculoEntregaRaio,
  type Coordenadas,
  type ConsultaCepRaio,
  type EntregaPedidoEntrada,
  type LocalizacaoEntrega,
  type Uf,
} from '@/contratos';
import { errosDaValidacao, type ErrosFormulario } from '@/utilitarios/erros-formulario';

import { CAMPOS_VAZIOS, lugarDaBusca, ruaDoCep, textoDoOpcional, type CamposEndereco, type EstadoEntrega } from './entrega';
import type { EnderecoLembrado } from './registro-cliente';

/** Bairro, cidade e UF do CEP (p2). A UF não aparece: sem ela, o servidor localiza pelo resto. */
export interface LugarRaio {
  readonly bairro: string;
  readonly cidade: string;
  readonly uf: Uf | '';
}

/** O que o cliente digita por o CEP não ter trazido; o resto vem do CEP e fica travado (R6-14). */
export type CamposLivres = Readonly<Record<'logradouro' | 'bairro' | 'cidade', boolean>>;

const TUDO_TRAVADO: CamposLivres = { logradouro: false, bairro: false, cidade: false };
export const TUDO_LIVRE: CamposLivres = { logradouro: true, bairro: true, cidade: true };

/** Livre só o que ficou vazio. */
function livresDe(logradouro: string | null, bairro: string | null, cidade: string): CamposLivres {
  return { logradouro: !logradouro, bairro: !bairro, cidade: cidade === '' };
}

export const LUGAR_VAZIO_RAIO: LugarRaio = { bairro: '', cidade: '', uf: '' };

/** De onde veio o pino: `encontrado` e `guardado` (p13) valem sem mapa; `aproximado`, só depois de `movido` (R6-9). */
export type OrigemPino = 'encontrado' | 'aproximado' | 'guardado' | 'movido';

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
export type Trabalho = 'ocioso' | 'cep' | 'localizando';

export interface EstadoRaio {
  /** O índice do endereço lembrado escolhido, `'outro'` para digitar, ou `null` antes de escolher. */
  readonly origem: number | 'outro' | null;
  /** Só os dígitos. */
  readonly cep: string;
  readonly campos: CamposEndereco;
  readonly lugar: LugarRaio;
  readonly livres: CamposLivres;
  readonly pino: PinoEntrega | null;
  /** Só existe quando o cliente precisa marcar o local no mapa: endereço impreciso (R6-9). */
  readonly vista: VistaMapa | null;
  readonly calculo: CalculoRaio;
  readonly trabalho: Trabalho;
  /** Aviso curto sobre o preenchimento (CEP). */
  readonly aviso: string | null;
}

export const MENSAGEM_FORA_DO_RAIO = 'Esta loja não entrega neste local.';

export const ZOOM_REGIAO = 14;

export function estadoRaioInicial(enderecosLembrados: number): EstadoRaio {
  return {
    origem: enderecosLembrados > 0 ? null : 'outro',
    cep: '',
    campos: CAMPOS_VAZIOS,
    lugar: LUGAR_VAZIO_RAIO,
    livres: TUDO_TRAVADO,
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
  return {
    ...estado,
    origem: 'outro',
    cep: de.cep,
    campos: de.campos,
    lugar: { bairro, cidade, uf: ufDoTexto(uf) },
    // A rua que o cliente digitou no modo bairro continua dele.
    livres: { ...livresDe(null, bairro, cidade), logradouro: !ruaDoCep(de.busca) },
  };
}

const LUGAR_VAZIO_BAIRRO = { bairro: '', cidade: '', uf: null };

function ufDoTexto(uf: string | null): Uf | '' {
  return uf === null ? '' : (uf as Uf);
}

/**
 * Um endereço lembrado vira o formulário. Com ponto guardado, a taxa é recalculada por ele (`calculando`, p13);
 * sem ponto (de loja no modo bairro) é endereço novo, ainda a localizar.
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
    livres: TUDO_TRAVADO,
    aviso: null,
    trabalho: 'ocioso',
    vista: null,
  };
  return ponto === undefined
    ? { ...base, pino: null, calculo: { etapa: 'nenhum' } }
    : { ...base, pino: { coordenadas: ponto, origem: 'guardado' }, calculo: { etapa: 'calculando' } };
}

const AVISO_CEP_NAO_ENCONTRADO = 'Não achamos este CEP. Digite o endereço.';
const AVISO_CEP_INCOMPLETO = 'Este CEP não traz o endereço completo. Digite o que falta.';
const AVISO_CEP_INDISPONIVEL = 'Não conseguimos consultar o CEP agora. Digite o endereço.';

/** O que o CEP preencheu fica travado; só o que o serviço não trouxe o cliente digita (p2, R6-14). */
export function aplicarCepRaio(estado: EstadoRaio, consulta: ConsultaCepRaio): EstadoRaio {
  if (consulta.situacao !== 'encontrado') {
    return { ...estado, trabalho: 'ocioso', livres: TUDO_LIVRE, aviso: consulta.situacao === 'nao_encontrado' ? AVISO_CEP_NAO_ENCONTRADO : AVISO_CEP_INDISPONIVEL };
  }
  const { logradouro, bairro, cidade, uf } = consulta.endereco;
  const livres = livresDe(logradouro, bairro, cidade);
  return {
    ...estado,
    trabalho: 'ocioso',
    aviso: livres.logradouro || livres.bairro ? AVISO_CEP_INCOMPLETO : null,
    campos: { ...estado.campos, logradouro: logradouro || '' },
    lugar: { bairro: bairro || '', cidade, uf },
    livres,
  };
}

const AVISO_MOVIDO = 'Confira se o pino está no local da entrega.';
const AVISO_APROXIMADO = 'Não achamos o endereço exato no mapa. Toque no local da entrega ou arraste o pino até ele.';

/** Aviso sobre o mapa enquanto o local não foi confirmado; confirmado, some. */
export function avisoDoMapa(estado: EstadoRaio): string | undefined {
  if (estado.pino === null || estado.calculo.etapa !== 'nenhum') {
    return undefined;
  }
  return estado.pino.origem === 'aproximado' ? AVISO_APROXIMADO : AVISO_MOVIDO;
}

/**
 * O local só se confirma com um pino que aponta para ele: o `aproximado` abre na região (ou na própria loja, com o
 * serviço de mapas fora do ar) e o cliente precisa levá-lo antes (p6).
 */
export function podeConfirmarLocal({ pino }: EstadoRaio): boolean {
  return pino !== null && pino.origem !== 'aproximado';
}

/**
 * Onde o servidor localizou o endereço: achado com precisão, a taxa já é calculada por ele, sem mapa; impreciso, o
 * mapa abre na região para o cliente marcar o local (p6, R6-9).
 */
export function aplicarLocalizacao(estado: EstadoRaio, localizacao: LocalizacaoEntrega): EstadoRaio {
  const { situacao, coordenadas } = localizacao;
  return {
    ...estado,
    trabalho: 'ocioso',
    aviso: null,
    pino: { coordenadas, origem: situacao },
    ...(situacao === 'encontrado'
      ? { vista: null, calculo: { etapa: 'calculando' } }
      : { vista: { centro: coordenadas, zoom: ZOOM_REGIAO }, calculo: { etapa: 'nenhum' } }),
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

/** O cliente mudou o endereço em texto: o ponto e a taxa eram de outro endereço e saem, até localizar o novo (S6-7). */
export function semLocal(estado: EstadoRaio): EstadoRaio {
  return { ...estado, pino: null, vista: null, calculo: { etapa: 'nenhum' }, trabalho: estado.trabalho === 'localizando' ? 'ocioso' : estado.trabalho };
}

/** Outro CEP é outro lugar: a rua, o bairro e a cidade do anterior saem (S6-7, R6-14). */
export function comOutroCep(estado: EstadoRaio, cep: string): EstadoRaio {
  return {
    ...semLocal(estado),
    origem: 'outro',
    cep,
    aviso: null,
    campos: { ...estado.campos, logradouro: '' },
    lugar: LUGAR_VAZIO_RAIO,
    livres: TUDO_TRAVADO,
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

/** O endereço completo que ainda não tem ponto, como chave de texto; `null` se não há o que localizar agora. */
export function localPendente(estado: EstadoRaio): string | null {
  const endereco = estado.pino !== null || estado.trabalho === 'cep' ? null : enderecoParaLocalizar(estado);
  return endereco === null ? null : JSON.stringify(endereco);
}

/** Não deu para localizar ou calcular: a mensagem fica no lugar da taxa, com "Tentar de novo". */
export function comFalha(estado: EstadoRaio, mensagem: string): EstadoRaio {
  return { ...estado, trabalho: 'ocioso', calculo: { etapa: 'falha', mensagem } };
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

const SEM_TAXA: EntregaRaioValidada = {
  sucesso: false,
  erros: { campos: {}, geral: 'Informe o endereço para ver a taxa de entrega.' },
};

/**
 * A entrega como o pedido a recebe: o endereço em texto validado pelo contrato, o ponto dele e a taxa da faixa
 * (`taxaEsperada`, p19, p23). Sem ponto com taxa, não há entrega (p6).
 */
export function entregaRaioEscolhida(estado: EstadoRaio): EntregaRaioValidada {
  if (estado.pino === null || estado.calculo.etapa !== 'atendido') {
    return SEM_TAXA;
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

/** O que o mapa mostra: o pino e para onde olhar; sem a vista, o endereço não precisa de mapa (R6-9). */
export function localNoMapa(estado: EstadoRaio): { readonly pino: PinoEntrega; readonly vista: VistaMapa } | null {
  return estado.pino === null || estado.vista === null ? null : { pino: estado.pino, vista: estado.vista };
}
