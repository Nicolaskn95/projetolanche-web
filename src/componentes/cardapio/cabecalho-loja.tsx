import type { LojaPublica } from '@/contratos';

import { CabecalhoEstilizado } from './cabecalho-estilizado';

/**
 * Cabeçalho do cardápio: a fachada da loja na cor dela (RF12), com o logo, o nome e se está
 * aberta agora, no estilo que o lojista escolheu (RF36; o padrão é o toldo). Segue
 * `recebendoPedidos`, pronto da API (RF20, RF23): loja pausada ou sem endereço não diz
 * "Aberta agora"; a tela não recalcula o horário.
 */
export function CabecalhoLoja({ loja }: { readonly loja: LojaPublica }) {
  return (
    <CabecalhoEstilizado
      estilo={loja.estiloCabecalho}
      escala="pagina"
      nome={loja.nome}
      situacao={loja.recebendoPedidos ? 'Aberta agora' : 'Fechada agora'}
      logoUrl={loja.logoUrl}
      capaUrl={loja.capaUrl}
      padraoFundo={loja.padraoFundo}
      nomeEhTitulo
    />
  );
}
