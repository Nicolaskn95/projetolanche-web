import { render } from '@testing-library/react';
import type { ReactElement } from 'react';

import { ProvedorCarrinho } from '@/carrinho/provedor-carrinho';

/** Renderiza dentro do carrinho da loja, como o layout de `[slug]` faz. */
export function renderizarNaLoja(tela: ReactElement, slug = 'lanche-do-ze') {
  return render(tela, { wrapper: ({ children }) => <ProvedorCarrinho slug={slug}>{children}</ProvedorCarrinho> });
}
