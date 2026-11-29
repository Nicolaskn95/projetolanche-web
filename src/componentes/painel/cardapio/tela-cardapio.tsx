'use client';

import { obterCardapioPainel } from '@/servicos/cardapio.servico';

import { AreaAlteravel } from '../area-alteravel';
import { TelaDoPainel } from '../tela-do-painel';
import { SecaoCategorias } from './secao-categorias';
import { SecaoGruposOpcoes } from './secao-grupos-opcoes';
import { SecaoProdutos } from './secao-produtos';

/**
 * Gestão do cardápio da loja da sessão (RF08). Lê o cardápio inteiro (categorias, produtos e
 * grupos de opções) e mostra cada parte numa seção.
 */
export function TelaCardapio() {
  return (
    <TelaDoPainel
      titulo="Cardápio"
      descricao="O que o cliente encontra ao abrir o seu link: as categorias, os produtos de cada uma e as opções que ele escolhe em cada produto."
      buscar={obterCardapioPainel}
      textoCarregando="Carregando o cardápio…"
      tituloFalha="Não foi possível abrir o cardápio"
    >
      {(cardapio, acoes) => (
        <AreaAlteravel>
        <div className="flex flex-col gap-6 md:gap-8">
          <SecaoCategorias categorias={cardapio.categorias} acoes={acoes} />
          <SecaoProdutos cardapio={cardapio} acoes={acoes} />
          <SecaoGruposOpcoes gruposOpcoes={cardapio.gruposOpcoes} acoes={acoes} />
        </div>
        </AreaAlteravel>
      )}
    </TelaDoPainel>
  );
}
