import { criarPaginaDeAviso } from '@/componentes/base/pagina-de-aviso';

/** Link de acompanhamento sem pedido (PEDIDO_NAO_ENCONTRADO) ou loja inexistente no slug. */
export default criarPaginaDeAviso({
  titulo: 'Pedido não encontrado',
  descricao: 'Não há nenhum pedido neste link. Confira o link que você recebeu ou fale com a lanchonete.',
});
