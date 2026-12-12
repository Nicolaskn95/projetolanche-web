import type { Coordenadas, EnderecoLoja, EnderecoLojaEntrada, LocalizacaoEnderecoLoja, ModoEntrega } from '@/contratos';

/** O que o mapa mostra: onde abre, o pino (se houver) e o aviso sobre o mapa. */
export interface VisaoMapa {
  readonly centro: Coordenadas;
  readonly zoom: number;
  readonly pino: Coordenadas | null;
  readonly aviso?: string;
}

/** Visão padrão do Brasil, quando não há ponto nem endereço achado (S6-4). */
export const VISAO_BRASIL: VisaoMapa = {
  centro: { latitude: -14.235, longitude: -51.9253 },
  zoom: 4,
  pino: null,
};

const ZOOM_ENCONTRADO = 17;
const ZOOM_APROXIMADO = 14;

export const AVISO_APROXIMADO = 'Não achamos o endereço exato. Arraste o pino até a porta da loja.';
export const AVISO_NAO_ENCONTRADO = 'Não conseguimos localizar o endereço. Aproxime o mapa e toque onde fica a loja.';
export const AVISO_PONTO_SERA_APAGADO =
  'O ponto da loja no mapa será apagado; confirme o pino para a entrega por raio.';
export const MOTIVO_CONFIRMAR_PINO = 'Confirme o pino no mapa para salvar o novo endereço.';

/** Mapa de uma loja que já tem o ponto gravado: abre nele, de perto; sem ponto, no Brasil. */
export function visaoInicial(pontoLoja: Coordenadas | null): VisaoMapa {
  return pontoLoja === null ? VISAO_BRASIL : { centro: pontoLoja, zoom: ZOOM_ENCONTRADO, pino: pontoLoja };
}

/**
 * Onde o mapa abre depois de localizar o endereço (p11, S6-4): `encontrado` no endereço; `aproximado` na região,
 * com aviso; `nao_encontrado` no ponto atual (o pino da tela) ou, sem ele, no Brasil, com aviso.
 */
export function visaoDaLocalizacao(resultado: LocalizacaoEnderecoLoja, pinoAtual: Coordenadas | null): VisaoMapa {
  if (resultado.situacao === 'encontrado') {
    return { centro: resultado.coordenadas, zoom: ZOOM_ENCONTRADO, pino: resultado.coordenadas };
  }
  if (resultado.situacao === 'aproximado') {
    return { centro: resultado.coordenadas, zoom: ZOOM_APROXIMADO, pino: resultado.coordenadas, aviso: AVISO_APROXIMADO };
  }
  const base = pinoAtual === null ? VISAO_BRASIL : visaoInicial(pinoAtual);
  return { ...base, aviso: AVISO_NAO_ENCONTRADO };
}

/** Os seis campos que movem o ponto (S6-3); o complemento não conta. */
export function chaveEndereco({ cep, logradouro, numero, bairro, cidade, uf }: EnderecoLojaEntrada | EnderecoLoja): string {
  return [cep, logradouro, numero, bairro, cidade, uf].join('|');
}

/** O endereço da tela difere do salvo? Endereço incompleto na tela não conta como mudança. */
export function enderecoMudou(tela: EnderecoLojaEntrada | null, salvo: EnderecoLoja | null): boolean {
  if (tela === null) {
    return false;
  }
  return salvo === null || chaveEndereco(tela) !== chaveEndereco(salvo);
}

/** Por que o Salvar está travado: no modo raio, endereço novo pede o pino confirmado (p12). */
export function motivoSalvarTravado(modo: ModoEntrega, mudou: boolean, confirmado: boolean): string | undefined {
  return modo === 'raio' && mudou && !confirmado ? MOTIVO_CONFIRMAR_PINO : undefined;
}

/** No modo bairro, endereço novo sem pino confirmado apaga o ponto gravado (S6-3). */
export function avisoPontoSeraApagado(modo: ModoEntrega, mudou: boolean, confirmado: boolean, temPontoGravado: boolean): string | undefined {
  return modo === 'bairro' && mudou && !confirmado && temPontoGravado ? AVISO_PONTO_SERA_APAGADO : undefined;
}

/** O pino da tela é o mesmo ponto gravado na loja? */
export function mesmoPonto(a: Coordenadas | null, b: Coordenadas | null): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return a.latitude === b.latitude && a.longitude === b.longitude;
}

export const NOTA_VALE_O_ANTERIOR = 'Até você salvar, valem o endereço e o pino anteriores.';

/**
 * Notas sempre visíveis sob o mapa: o que vale até salvar (só há "anterior" se a loja já tinha endereço) e,
 * no modo bairro, que o ponto será apagado.
 */
export function notasDoMapa(entrada: {
  readonly modo: ModoEntrega;
  readonly lojaTemEndereco: boolean;
  readonly pontoGravado: Coordenadas | null;
  readonly pino: Coordenadas | null;
  readonly mudou: boolean;
  readonly confirmado: boolean;
}): string[] {
  const { modo, lojaTemEndereco, pontoGravado, pino, mudou, confirmado } = entrada;
  const notas: string[] = [];
  if (lojaTemEndereco && (mudou || !mesmoPonto(pino, pontoGravado))) {
    notas.push(NOTA_VALE_O_ANTERIOR);
  }
  const apagar = avisoPontoSeraApagado(modo, mudou, confirmado, pontoGravado !== null);
  if (apagar !== undefined) {
    notas.push(apagar);
  }
  return notas;
}
