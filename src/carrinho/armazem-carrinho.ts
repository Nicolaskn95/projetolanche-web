/*
 * O carrinho de uma loja no aparelho (RF03: "salvo no aparelho e separado por loja"), na
 * chave `projetolanche:carrinho:<slug>`. O armazenamento do navegador pode falhar
 * (navegação privada, cota, bloqueio): aí o carrinho vive só em memória e a tela segue igual.
 */
import { novoCarrinho } from './carrinho';
import { interpretarCarrinho, type Carrinho } from './esquema-carrinho';

export interface ArmazemCarrinho {
  /** O carrinho atual; o mesmo objeto até a próxima mudança. */
  readonly obter: () => Carrinho;
  /** Chama `aoMudar` a cada mudança; devolve a função que cancela. */
  readonly assinar: (aoMudar: () => void) => () => void;
  readonly mudar: (transformar: (carrinho: Carrinho) => Carrinho) => void;
}

/**
 * Lê o carrinho guardado na primeira consulta. Sem carrinho válido, cria um novo, com a
 * chave de `novaChave` (RNF10: a chave nasce com o carrinho).
 */
export function criarArmazemCarrinho(slug: string, novaChave: () => string = () => crypto.randomUUID()): ArmazemCarrinho {
  const chave = `projetolanche:carrinho:${slug}`;
  const ouvintes = new Set<() => void>();
  let atual: Carrinho | undefined;
  const obter = () => {
    if (atual === undefined) {
      const guardado = lerGuardado(chave);
      atual = guardado === null ? novoCarrinho(novaChave()) : guardado;
    }
    return atual;
  };
  return {
    obter,
    assinar(aoMudar) {
      ouvintes.add(aoMudar);
      return () => ouvintes.delete(aoMudar);
    },
    mudar(transformar) {
      atual = transformar(obter());
      guardar(chave, atual);
      ouvintes.forEach((aoMudar) => aoMudar());
    },
  };
}

function lerGuardado(chave: string): Carrinho | null {
  try {
    const guardado = localStorage.getItem(chave);
    return guardado === null ? null : interpretarCarrinho(guardado);
  } catch {
    return null;
  }
}

function guardar(chave: string, carrinho: Carrinho): void {
  try {
    localStorage.setItem(chave, JSON.stringify(carrinho));
  } catch {
    // Sem armazenamento, o carrinho continua em memória.
  }
}
