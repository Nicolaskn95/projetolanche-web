'use client';

import { obterCardapioPainel } from '@/servicos/cardapio.servico';

import { TelaDoPainel } from '../tela-do-painel';
import { SecaoCategorias } from './secao-categorias';
import { SecaoGruposOpcoes } from './secao-grupos-opcoes';

/**
 * Gestão do cardápio da loja da sessão (RF08). Lê o cardápio inteiro (categorias, produtos e
 * grupos de opções); por enquanto mostra as categorias e os grupos de opções.
 */
export function TelaCardapio() {
  return (
    <TelaDoPainel
      titulo="Cardápio"
      descricao="O que o cliente encontra ao abrir o seu link: as categorias e as opções que ele escolhe em cada produto."
      buscar={obterCardapioPainel}
      textoCarregando="Carregando o cardápio…"
      tituloFalha="Não foi possível abrir o cardápio"
    >
      {(cardapio, acoes) => (
        <div className="flex flex-col gap-6 md:gap-8">
          <SecaoCategorias categorias={cardapio.categorias} acoes={acoes} />
          <SecaoGruposOpcoes gruposOpcoes={cardapio.gruposOpcoes} acoes={acoes} />
        </div>
      )}
    </TelaDoPainel>
  );
}
