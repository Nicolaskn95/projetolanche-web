/*
 * Aviso de que o servidor recusou uma alteração por `PAINEL_SOMENTE_LEITURA` (RF33, RF14). O cliente HTTP
 * avisa; o layout do painel ouve e lê a assinatura de novo. Quem chamou continua recebendo o erro.
 */

type Ouvinte = () => void;

const ouvintes = new Set<Ouvinte>();

/** Registra quem quer saber da recusa; devolve a função que cancela. */
export function ouvirPainelSomenteLeitura(ouvinte: Ouvinte): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function avisarPainelSomenteLeitura(): void {
  ouvintes.forEach((ouvinte) => ouvinte());
}
