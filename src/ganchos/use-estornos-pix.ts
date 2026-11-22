'use client';

import { useState } from 'react';

import type { PedidoPainel } from '@/contratos';
import { listarEstornosPix } from '@/servicos/pedidos-painel.servico';
import { avisoDoEstorno, comEstornoAtual, orientacaoDoEstorno } from '@/utilitarios/estornos-pix';

import { useRecursoDaSessao } from './use-recurso-da-sessao';

/** Aviso do resultado de um estorno (E3-5 (b)); fica na tela até o lojista fechar. */
export interface AvisoEstorno {
  readonly numero: number;
  readonly texto: string;
  readonly falhou: boolean;
}

/**
 * A lista "Estornos de hoje" (RF26, E3-5 (b)) e os avisos do resultado. `registrar` recebe o
 * pedido que chegou pelo tempo real ou pela resposta da recusa e do cancelamento: troca a linha
 * da lista e, se o estorno terminou ou falhou, mostra o aviso (uma vez por resultado).
 */
export function useEstornosPix() {
  const { estado, tentarDeNovo, acoes } = useRecursoDaSessao(listarEstornosPix);
  const [avisos, setAvisos] = useState<readonly AvisoEstorno[]>([]);

  function registrar(pedido: PedidoPainel) {
    acoes.atualizar((lista) => comEstornoAtual(lista, pedido));
    const texto = avisoDoEstorno(pedido);
    if (texto !== null) {
      const aviso = { numero: pedido.numero, texto, falhou: orientacaoDoEstorno(pedido) !== null };
      setAvisos((atuais) => (atuais.some((atual) => atual.texto === texto) ? atuais : [...atuais, aviso]));
    }
  }

  function fecharAviso(texto: string) {
    setAvisos((atuais) => atuais.filter((aviso) => aviso.texto !== texto));
  }

  return { estado, tentarDeNovo, recarregar: acoes.recarregar, registrar, avisos, fecharAviso };
}
