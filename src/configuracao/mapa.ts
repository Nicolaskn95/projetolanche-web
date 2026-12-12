/** Provedor do mapa: só a configuração muda ao trocar de provedor (R6-3, S6-12). */
export interface ConfiguracaoMapa {
  /** Modelo de URL das imagens (`.../{z}/{x}/{y}.png`). Ausente ou vazio: o mapa abre sem imagens de fundo. */
  readonly urlTiles: string | undefined;
  /** Texto de atribuição exigido pelo provedor, mostrado no canto do mapa. */
  readonly atribuicao: string | undefined;
}

/** Lê as variáveis `NEXT_PUBLIC_MAPA_*`; o Next só as embute com o nome escrito por inteiro. */
export function configuracaoDoMapa(): ConfiguracaoMapa {
  return {
    urlTiles: process.env.NEXT_PUBLIC_MAPA_URL_TILES,
    atribuicao: process.env.NEXT_PUBLIC_MAPA_ATRIBUICAO,
  };
}
