import { useState } from 'react';

import { PAGAMENTO_INICIAL } from './pagamento';

/**
 * A forma de pagamento escolhida e se o servidor já recusou o PIX (PIX_INDISPONIVEL, RF06, RF29).
 * Recusado o PIX, a opção sai e a escolha volta a ficar em branco: o cliente escolhe outra forma
 * e envia com a mesma chave.
 */
export function usePagamento() {
  const [pagamento, setPagamento] = useState(PAGAMENTO_INICIAL);
  const [pixRecusado, setPixRecusado] = useState(false);
  function recusarPix() {
    setPixRecusado(true);
    setPagamento(PAGAMENTO_INICIAL);
  }
  return { pagamento, setPagamento, pixRecusado, recusarPix };
}
