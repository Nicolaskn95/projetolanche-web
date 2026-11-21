import type { CorHex } from '@/contratos';

/** Cor de texto legível sobre a cor principal da loja: preto ou branco (seção 3.4). */
export type CorContraste = '#000000' | '#ffffff';

/** Variáveis CSS do tema white label (RNF07), lidas pelos tokens `principal` do Tailwind. */
export interface VariaveisTema {
  readonly '--cor-principal': CorHex;
  readonly '--cor-principal-contraste': CorContraste;
}

/** Peso de cada canal (vermelho, verde, azul) na luminância, como na WCAG. */
const PESOS_CANAIS = [0.2126, 0.7152, 0.0722] as const;

/** Expoente que aproxima a curva do sRGB para voltar à intensidade linear da luz. */
const GAMA = 2.2;

/** Folga da fórmula de contraste da WCAG, que evita divisão por zero no preto. */
const FOLGA = 0.05;

/** Luminância relativa, de 0 (preto) a 1 (branco), de uma cor já validada `#RRGGBB`. */
function luminancia(cor: CorHex): number {
  return PESOS_CANAIS.reduce((soma, peso, indice) => {
    const canal = Number.parseInt(cor.slice(1 + indice * 2, 3 + indice * 2), 16) / 255;
    return soma + peso * canal ** GAMA;
  }, 0);
}

/**
 * Preto ou branco, o que tiver mais contraste com a cor (razão de contraste da WCAG).
 * Assim o texto continua legível com qualquer cor que o lojista escolher.
 */
export function corDeContraste(cor: CorHex): CorContraste {
  const comFolga = luminancia(cor) + FOLGA;
  const opcoes: readonly { readonly cor: CorContraste; readonly contraste: number }[] = [
    { cor: '#000000', contraste: comFolga / FOLGA },
    { cor: '#ffffff', contraste: (1 + FOLGA) / comFolga },
  ];
  // Nenhuma cor `#RRGGBB` empata os dois contrastes; a de maior contraste vem primeiro.
  return [...opcoes].sort((a, b) => b.contraste - a.contraste)[0].cor;
}

/** As duas variáveis do tema para a cor principal da loja. */
export function variaveisTema(corPrincipal: CorHex): VariaveisTema {
  return {
    '--cor-principal': corPrincipal,
    '--cor-principal-contraste': corDeContraste(corPrincipal),
  };
}

/**
 * A regra CSS que o layout do cardápio escreve no HTML do servidor: as variáveis do tema no
 * `:root`. A cor chega validada por `corHexSchema`, então não há como ela fechar a regra.
 */
export function regraCssTema(corPrincipal: CorHex): string {
  const declaracoes = Object.entries(variaveisTema(corPrincipal)).map(
    ([nome, valor]) => `${nome}:${valor}`,
  );
  return `:root{${declaracoes.join(';')}}`;
}
