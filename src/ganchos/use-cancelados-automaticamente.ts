'use client';

import { useRef, useState } from 'react';

import type { PedidoPainel } from '@/contratos';
import { listarCanceladosAutomaticamente } from '@/servicos/pedidos-painel.servico';

import type { AvisoEstorno } from './use-estornos-pix';
import { useRecursoDaSessao } from './use-recurso-da-sessao';

/**
 * A lista "Cancelados automaticamente" de hoje (RF38) e o aviso de cada cancelamento, que fica na
 * tela até o lojista fechar. `registrar` recebe o pedido de `pedido:cancelado_automaticamente`:
 * mostra o aviso, chama `aoCancelar` (o som) uma só vez por pedido e relê a lista.
 */
export function useCanceladosAutomaticamente(aoCancelar: () => void) {
  const { estado, tentarDeNovo, acoes } = useRecursoDaSessao(listarCanceladosAutomaticamente);
  const [avisos, setAvisos] = useState<readonly AvisoEstorno[]>([]);
  const jaAvisados = useRef(new Set<string>());

  function registrar(pedido: PedidoPainel) {
    acoes.recarregar();
    if (jaAvisados.current.has(pedido.id)) {
      return;
    }
    jaAvisados.current.add(pedido.id);
    const texto = `Pedido #${pedido.numero} cancelado automaticamente: a loja não confirmou a tempo.`;
    setAvisos((atuais) => [...atuais, { numero: pedido.numero, texto, falhou: false }]);
    aoCancelar();
  }

  function fecharAviso(texto: string) {
    setAvisos((atuais) => atuais.filter((aviso) => aviso.texto !== texto));
  }

  return { estado, tentarDeNovo, recarregar: acoes.recarregar, registrar, avisos, fecharAviso };
}
