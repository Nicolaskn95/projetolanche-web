import { criarPaginaDeAviso } from '@/componentes/base/pagina-de-aviso';

/** Loja inexistente (LOJA_NAO_ENCONTRADA), usada pelo layout da loja a partir da etapa 1. */
export default criarPaginaDeAviso({
  titulo: 'Loja não encontrada',
  descricao: 'Não há nenhuma loja neste endereço. Confira o link com a lanchonete.',
});
