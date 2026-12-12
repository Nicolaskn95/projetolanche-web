import {
  type FaixaDistancia,
  PASSO_TETO_FAIXA_METROS,
  RAIO_MAXIMO_METROS,
  salvarFaixasDistanciaEntradaSchema,
  TETO_MINIMO_FAIXA_METROS,
} from '@/contratos';
import { centavosEmTextoReais, reaisParaCentavos } from './dinheiro';

/*
 * Faixas de distância da entrega por raio (RF11; p4, p7, p8, p15, p25), na tela do painel. O servidor recebe só a
 * lista final; a prévia de uma mudança de raio é calculada aqui e nunca vai ao servidor antes de Salvar.
 */

export type SituacaoFaixa = 'intacta' | 'ajustada' | 'removida';

/** Uma faixa da lista salva e o que acontece com ela quando o raio muda; `final` é `null` se for removida. */
export interface ItemPrevia {
  readonly original: FaixaDistancia;
  readonly situacao: SituacaoFaixa;
  readonly final: FaixaDistancia | null;
}

/**
 * Prévia do novo raio (p8, p25): reduzir mantém as faixas de teto menor, ajusta a primeira de teto maior para o novo
 * raio (mantendo o valor) e remove as seguintes; aumentar estende o teto da última. A lista final nunca fica vazia
 * nem com faixa acima do raio. `novoRaioMetros` já é um raio válido (`kmEmMetros`).
 */
export function previaDoRaio(faixas: readonly FaixaDistancia[], novoRaioMetros: number): ItemPrevia[] {
  const primeiraNoRaio = faixas.findIndex((faixa) => faixa.tetoMetros >= novoRaioMetros);
  const indiceDoRaio = primeiraNoRaio === -1 ? faixas.length - 1 : primeiraNoRaio;
  return faixas.map((original, indice) => {
    if (indice > indiceDoRaio) {
      return { original, situacao: 'removida', final: null };
    }
    if (indice < indiceDoRaio || original.tetoMetros === novoRaioMetros) {
      return { original, situacao: 'intacta', final: original };
    }
    return { original, situacao: 'ajustada', final: { ...original, tetoMetros: novoRaioMetros } };
  });
}

/** A lista que a prévia deixa, sem as removidas. */
export function faixasDaPrevia(previa: readonly ItemPrevia[]): FaixaDistancia[] {
  return previa.flatMap((item) => (item.final === null ? [] : [item.final]));
}

function palavra(quantidade: number, singular: string, plural: string): string {
  return `${quantidade} ${quantidade === 1 ? singular : plural}`;
}

interface Comparacao {
  readonly mantidas: number;
  readonly ajustadas: readonly { antes: FaixaDistancia; depois: FaixaDistancia }[];
  readonly removidas: number;
  readonly adicionadas: number;
}

/** Compara por posição a lista salva com a final. */
function compararFaixas(salvas: readonly FaixaDistancia[], finais: readonly FaixaDistancia[]): Comparacao {
  const comuns = Math.min(salvas.length, finais.length);
  const pares = Array.from({ length: comuns }, (_, i) => ({ antes: salvas[i] as FaixaDistancia, depois: finais[i] as FaixaDistancia }));
  const ajustadas = pares.filter(({ antes, depois }) => antes.tetoMetros !== depois.tetoMetros || antes.taxa !== depois.taxa);
  return {
    mantidas: comuns - ajustadas.length,
    ajustadas,
    removidas: salvas.length - comuns,
    adicionadas: finais.length - comuns,
  };
}

/** "1 ajustada para 6 km": o novo teto só aparece quando uma única faixa mudou e foi o teto dela. */
function textoDasAjustadas(ajustadas: Comparacao['ajustadas']): string {
  const unica = ajustadas.length === 1 ? ajustadas[0] : undefined;
  const teto = unica !== undefined && unica.antes.tetoMetros !== unica.depois.tetoMetros ? ` para ${metrosEmKm(unica.depois.tetoMetros)} km` : '';
  return `${palavra(ajustadas.length, 'ajustada', 'ajustadas')}${teto}`;
}

/**
 * O que Salvar muda, para a confirmação (p8). Ex.: "2 faixas mantidas, 1 ajustada para 6 km, 1 removida".
 * Vazio quando nada mudou.
 */
export function resumoDaAlteracao(salvas: readonly FaixaDistancia[], finais: readonly FaixaDistancia[]): string {
  const { mantidas, ajustadas, removidas, adicionadas } = compararFaixas(salvas, finais);
  if (ajustadas.length === 0 && removidas === 0 && adicionadas === 0) {
    return '';
  }
  return [
    mantidas > 0 && palavra(mantidas, 'faixa mantida', 'faixas mantidas'),
    ajustadas.length > 0 && textoDasAjustadas(ajustadas),
    removidas > 0 && palavra(removidas, 'removida', 'removidas'),
    adicionadas > 0 && palavra(adicionadas, 'adicionada', 'adicionadas'),
  ]
    .filter((parte) => parte !== false)
    .join(', ');
}

/** Km digitados (uma casa decimal, vírgula ou ponto) em metros; `undefined` se o contrato recusaria. */
export function kmEmMetros(texto: string): number | undefined {
  const limpo = texto.trim();
  if (!/^\d+(?:[,.]\d)?$/.test(limpo)) {
    return undefined;
  }
  const metros = Math.round(Number(limpo.replace(',', '.')) * 10) * PASSO_TETO_FAIXA_METROS;
  return metros >= TETO_MINIMO_FAIXA_METROS && metros <= RAIO_MAXIMO_METROS ? metros : undefined;
}

/** O raio que a alça do mapa pede, na mesma precisão e nos mesmos limites do campo "Raio (km)". */
export function raioDaAlca(metros: number): number {
  const passos = Math.round(metros / PASSO_TETO_FAIXA_METROS);
  return Math.min(RAIO_MAXIMO_METROS, Math.max(TETO_MINIMO_FAIXA_METROS, passos * PASSO_TETO_FAIXA_METROS));
}

/** Metros como km para ler e digitar: "2", "2,5". */
export function metrosEmKm(metros: number): string {
  return (metros / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}

/** "Até 2 km" e, nas seguintes, "Acima de 2 km até 5 km" (teto inclusivo, p15). */
export function rotuloDaFaixa(faixas: readonly FaixaDistancia[], indice: number): string {
  const ate = `${metrosEmKm((faixas[indice] as FaixaDistancia).tetoMetros)} km`;
  return indice === 0 ? `Até ${ate}` : `Acima de ${metrosEmKm((faixas[indice - 1] as FaixaDistancia).tetoMetros)} km até ${ate}`;
}

const METROS_POR_PIXEL_NO_ZOOM_0 = 156_543;
const LARGURA_DO_CIRCULO_PIXELS = 240;
const ZOOM_MINIMO = 3;
const ZOOM_MAXIMO = 17;

/** Zoom em que o círculo do raio cabe no mapa (largura de ~240 px), para a latitude da loja. */
export function zoomParaRaio(raioMetros: number, latitude: number): number {
  const metrosPorPixel = (2 * raioMetros) / LARGURA_DO_CIRCULO_PIXELS;
  const zoom = Math.log2((METROS_POR_PIXEL_NO_ZOOM_0 * Math.cos((latitude * Math.PI) / 180)) / metrosPorPixel);
  return Math.min(ZOOM_MAXIMO, Math.max(ZOOM_MINIMO, Math.floor(zoom)));
}

/** A faixa como os campos da tela a mostram: km e reais, em texto. */
export interface LinhaFaixa {
  readonly teto: string;
  readonly taxa: string;
}

export const LINHA_FAIXA_VAZIA: LinhaFaixa = { teto: '', taxa: '' };

export function linhaDaFaixa(faixa: FaixaDistancia): LinhaFaixa {
  return { teto: metrosEmKm(faixa.tetoMetros), taxa: centavosEmTextoReais(faixa.taxa) };
}

/** Os campos de uma linha em faixa; `undefined` se algum ainda não vale (a tela mostra o erro ao salvar). */
export function faixaDaLinha({ teto, taxa }: LinhaFaixa): FaixaDistancia | undefined {
  const tetoMetros = kmEmMetros(teto);
  return tetoMetros === undefined || taxa === '' ? undefined : { tetoMetros, taxa: reaisParaCentavos(taxa) };
}

export const ERRO_TETO_FAIXA = 'Informe a distância em km, de 0,1 a 50, com no máximo uma casa decimal.';
export const ERRO_TAXA_FAIXA = 'Informe o valor da entrega; zero é entrega grátis.';

/** O que falta em cada campo de uma linha que não virou faixa. */
export function errosDaLinha({ teto, taxa }: LinhaFaixa): { teto?: string; taxa?: string } {
  return {
    ...(kmEmMetros(teto) === undefined && { teto: ERRO_TETO_FAIXA }),
    ...(taxa === '' && { taxa: ERRO_TAXA_FAIXA }),
  };
}

/** O que a tela deriva do que o lojista digitou: a prévia do raio, a lista final e o que mostrar. */
export interface RascunhoDerivado {
  /** As linhas já viradas em faixas, ou `null` se alguma ainda não vale. */
  readonly base: FaixaDistancia[] | null;
  readonly previa: ItemPrevia[] | null;
  /** A lista que Salvar enviaria (a prévia aplicada, ou a base). */
  readonly finais: FaixaDistancia[] | null;
  readonly raioMetros: number | undefined;
  readonly raioTexto: string;
  readonly erroRaio: string | undefined;
  /** O texto de cada linha da lista: a da prévia (sem as removidas) ou as digitadas. */
  readonly linhasMostradas: LinhaFaixa[];
}

export const ERRO_RAIO = 'Informe o raio de 0,1 a 50 km, com no máximo uma casa decimal.';

/** As linhas viradas em faixas; `null` se alguma ainda não vale. */
function faixasDasLinhas(linhas: readonly LinhaFaixa[]): FaixaDistancia[] | null {
  const lidas = linhas.map(faixaDaLinha);
  return lidas.every((faixa) => faixa !== undefined) ? (lidas as FaixaDistancia[]) : null;
}

/** A prévia do raio digitado; `null` sem faixas válidas, sem raio digitado ou com o raio inválido. */
function previaDoRaioDigitado(base: FaixaDistancia[] | null, raioDigitado: string | null): ItemPrevia[] | null {
  const raioAlvo = raioDigitado === null ? undefined : kmEmMetros(raioDigitado);
  return base === null || raioAlvo === undefined ? null : previaDoRaio(base, raioAlvo);
}

function raioEmTexto(raioMetros: number | undefined): string {
  return raioMetros === undefined ? '' : metrosEmKm(raioMetros);
}

/** `raioDigitado` é o texto de "Raio (km)"; `null` acompanha o teto da última faixa. */
export function derivarRascunho(linhas: readonly LinhaFaixa[], raioDigitado: string | null): RascunhoDerivado {
  const base = faixasDasLinhas(linhas);
  const previa = previaDoRaioDigitado(base, raioDigitado);
  const finais = previa === null ? base : faixasDaPrevia(previa);
  const raioMetros = finais === null ? undefined : (finais.at(-1) as FaixaDistancia).tetoMetros;
  return {
    base,
    previa,
    finais,
    raioMetros,
    raioTexto: raioDigitado ?? raioEmTexto(raioMetros),
    erroRaio: raioDigitado !== null && kmEmMetros(raioDigitado) === undefined ? ERRO_RAIO : undefined,
    linhasMostradas: previa === null ? [...linhas] : faixasDaPrevia(previa).map(linhaDaFaixa),
  };
}

export type ErrosLinhas = Readonly<Record<string, string>>;

/** O que o navegador recusa na lista final, pelo contrato: erro por campo (`faixas.N.tetoMetros`) e o do topo. */
export function errosDaListaFinal(finais: readonly FaixaDistancia[]): { linhas: ErrosLinhas; geral: string } | null {
  const validacao = salvarFaixasDistanciaEntradaSchema.safeParse({ faixas: finais });
  if (validacao.success) {
    return null;
  }
  const linhas: Record<string, string> = {};
  for (const { path, message } of validacao.error.issues) {
    linhas[path.join('.')] ??= message;
  }
  return { linhas, geral: (validacao.error.issues[0] as { message: string }).message };
}

/** Erros de cada campo das linhas ainda inválidas: `faixas.N.tetoMetros` e `faixas.N.taxa`. */
export function errosDasLinhas(linhas: readonly LinhaFaixa[]): ErrosLinhas {
  const erros: Record<string, string> = {};
  linhas.forEach((linha, i) => {
    const { teto, taxa } = errosDaLinha(linha);
    if (teto !== undefined) {
      erros[`faixas.${i}.tetoMetros`] = teto;
    }
    if (taxa !== undefined) {
      erros[`faixas.${i}.taxa`] = taxa;
    }
  });
  return erros;
}
