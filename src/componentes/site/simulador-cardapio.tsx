'use client';

import { useState } from 'react';

import type { EstiloCabecalho, PadraoFundo } from '@/contratos';

import {
  aplicarCorCustomizada,
  CONFIGURACAO_INICIAL,
  type ConfiguracaoCardapioPrevia,
  type CorPreviaId,
  type ItemSimulador,
} from './dados-simulador';
import { PainelControleSimulador } from './painel-controle-simulador';
import { PreviaCelularSimulador } from './previa-celular-simulador';

interface ResumoCarrinhoPrevia {
  readonly quantidade: number;
  readonly totalCentavos: number;
}

const CARRINHO_VAZIO: ResumoCarrinhoPrevia = { quantidade: 0, totalCentavos: 0 };

/** Simulador interativo na página inicial: personaliza e exibe o cardápio ao vivo. */
export function SimuladorCardapio() {
  const [config, setConfig] = useState<ConfiguracaoCardapioPrevia>(CONFIGURACAO_INICIAL);
  const [carrinho, setCarrinho] = useState<ResumoCarrinhoPrevia>(CARRINHO_VAZIO);

  function alterarNome(nome: string) {
    setConfig((atual) => ({ ...atual, nome }));
  }

  function escolherCorPreset(corId: CorPreviaId) {
    setConfig((atual) => ({ ...atual, corId, corCustomizada: null }));
  }

  function escolherCorCustomizada(valor: string) {
    setConfig((atual) => aplicarCorCustomizada(atual, valor));
  }

  function alternarAberta() {
    setConfig((atual) => ({ ...atual, aberta: !atual.aberta }));
  }

  function alterarTempo(tempoEntregaMinutos: number) {
    setConfig((atual) => ({ ...atual, tempoEntregaMinutos }));
  }

  function alterarMinimo(pedidoMinimoCentavos: number) {
    setConfig((atual) => ({ ...atual, pedidoMinimoCentavos }));
  }

  function alternarEsgotado() {
    setConfig((atual) => ({ ...atual, itemEsgotado: !atual.itemEsgotado }));
  }

  function escolherPadraoFundo(padraoFundo: PadraoFundo) {
    setConfig((atual) => ({ ...atual, padraoFundo }));
  }

  function escolherEstiloCabecalho(estiloCabecalho: EstiloCabecalho) {
    setConfig((atual) => ({ ...atual, estiloCabecalho }));
  }

  function adicionarItem(item: ItemSimulador) {
    setCarrinho((atual) => ({
      quantidade: atual.quantidade + 1,
      totalCentavos: atual.totalCentavos + item.precoCentavos,
    }));
  }

  function limparCarrinho() {
    setCarrinho(CARRINHO_VAZIO);
  }

  return (
    <div className="grid items-start gap-5 rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs sm:grid-cols-2 sm:p-5">
      <PainelControleSimulador
        config={config}
        aoAlterarNome={alterarNome}
        aoEscolherCorPreset={escolherCorPreset}
        aoEscolherCorCustomizada={escolherCorCustomizada}
        aoAlternarAberta={alternarAberta}
        aoAlterarTempo={alterarTempo}
        aoAlterarMinimo={alterarMinimo}
        aoAlternarEsgotado={alternarEsgotado}
        aoEscolherPadraoFundo={escolherPadraoFundo}
        aoEscolherEstiloCabecalho={escolherEstiloCabecalho}
      />
      <PreviaCelularSimulador
        config={config}
        totalItens={carrinho.quantidade}
        totalCentavos={carrinho.totalCentavos}
        aoAdicionarItem={adicionarItem}
        aoLimparCarrinho={limparCarrinho}
      />
    </div>
  );
}
