import { TelaCheckout } from '@/componentes/checkout/tela-checkout';

import { criarPaginaDaLoja } from '../cardapio-da-requisicao';

/** Checkout da loja do slug (RF04, RF05, RF16), com o 404 do cardápio (seção 3.7). */
export default criarPaginaDaLoja(TelaCheckout);
