'use client';

import { obterCardapioPainel } from '@/servicos/cardapio.servico';

import { TelaDoPainel } from '../tela-do-painel';
import { SecaoCategorias } from './secao-categorias';

/**
 * Gestão do cardápio da loja da sessão (RF08). Lê o cardápio inteiro (categorias, produtos e
 * grupos de opções); por enquanto mostra só as categorias.
 */
export function TelaCardapio() {
  return (
    <TelaDoPainel
      titulo="Cardápio"
      descricao="O que o cliente encontra ao abrir o seu link, organizado em categorias."
      buscar={obterCardapioPainel}
      textoCarregando="Carregando o cardápio…"
      tituloFalha="Não foi possível abrir o cardápio"
    >
      {(cardapio, acoes) => <SecaoCategorias categorias={cardapio.categorias} acoes={acoes} />}
    </TelaDoPainel>
  );
}
