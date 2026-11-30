'use client';

import { useCallback } from 'react';

import { LinkTexto } from '@/componentes/base/link-texto';
import { QuadroAviso } from '@/componentes/base/quadro-aviso';
import {
  type HistoricoPedidosCliente,
  type PedidoHistoricoCliente,
  ROTULOS_STATUS_PEDIDO,
} from '@/contratos';
import { temCodigo } from '@/servicos/api/erro-api';
import { listarPedidosCliente } from '@/servicos/clientes.servico';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { dataEHoraNaLoja } from '@/utilitarios/data-hora-loja';
import { formatarTelefone } from '@/utilitarios/formatar-contato';

import { ListaVazia } from '../cardapio/secao-cardapio';
import { TelaDoPainel } from '../tela-do-painel';
import { CarregarMais } from './carregar-mais';
import { ExclusaoDadosCliente } from './exclusao-dados-cliente';

const TITULO_LISTA = 'Pedidos do cliente';

function VoltarParaClientes() {
  return (
    <LinkTexto href="/painel/clientes" className="self-start">
      Voltar para clientes
    </LinkTexto>
  );
}

function LinhaPedido({ pedido }: { readonly pedido: PedidoHistoricoCliente }) {
  return (
    <li className="grid gap-x-6 gap-y-1 rounded-xl border border-borda bg-superficie p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center md:px-6">
      <span className="font-titulo text-lg font-bold tabular-nums">#{pedido.numero}</span>
      <span className="flex flex-col text-sm text-texto-suave">
        <span>{dataEHoraNaLoja(pedido.criadoEm)}</span>
        <span>
          <span className="font-semibold text-texto">{ROTULOS_STATUS_PEDIDO[pedido.status]}</span>
          {' · '}
          {pedido.tipo === 'delivery' ? 'Delivery' : 'Retirada'}
        </span>
      </span>
      <span className="font-semibold tabular-nums sm:text-right">{formatarCentavos(pedido.total)}</span>
    </li>
  );
}

function juntarPaginas(atual: HistoricoPedidosCliente | null, pagina: HistoricoPedidosCliente): HistoricoPedidosCliente {
  if (atual === null) {
    return pagina;
  }
  return { ...atual, pedidos: [...atual.pedidos, ...pagina.pedidos], proximoCursor: pagina.proximoCursor };
}

/** `null` quando a API diz que o cliente não existe nesta loja; qualquer outra falha segue como falha da tela. */
async function buscarOuNulo(chamada: () => Promise<HistoricoPedidosCliente>): Promise<HistoricoPedidosCliente | null> {
  try {
    return await chamada();
  } catch (erro) {
    if (temCodigo(erro, 'CLIENTE_NAO_ENCONTRADO')) {
      return null;
    }
    throw erro;
  }
}

const TEXTOS_TELA = {
  titulo: 'Histórico do cliente',
  descricao: 'Os pedidos deste cliente na loja, do mais recente para o mais antigo, em qualquer status.',
  textoCarregando: 'Carregando o histórico…',
  tituloFalha: 'Não foi possível abrir o histórico',
} as const;

/** Histórico de pedidos de um cliente (RF13): o cliente no topo e os pedidos dele, com "Carregar mais". */
export function TelaHistoricoCliente({ clienteId }: { readonly clienteId: string }) {
  const buscar = useCallback(
    (token: string) => buscarOuNulo(() => listarPedidosCliente(token, clienteId)),
    [clienteId],
  );
  const buscarPagina = useCallback(
    (token: string, cursor: string) => listarPedidosCliente(token, clienteId, cursor),
    [clienteId],
  );

  return (
    <TelaDoPainel {...TEXTOS_TELA} buscar={buscar}>
      {(historico, acoes) =>
        historico === null ? (
          <QuadroAviso titulo="Cliente não encontrado." texto="Volte à lista para escolher outro cliente.">
            <VoltarParaClientes />
          </QuadroAviso>
        ) : (
          <div className="flex flex-col gap-5">
            <VoltarParaClientes />
            <div className="flex flex-col">
              <h2 className="font-titulo text-2xl font-bold break-words">{historico.cliente.nome}</h2>
              <p className="tabular-nums text-texto-suave">{formatarTelefone(historico.cliente.whatsapp)}</p>
            </div>
            <ExclusaoDadosCliente clienteId={historico.cliente.id} nome={historico.cliente.nome} />
            {historico.pedidos.length === 0 ? (
              <ListaVazia titulo="Nenhum pedido deste cliente." texto="Os pedidos dele aparecem aqui." />
            ) : (
              <ul aria-label={TITULO_LISTA} className="flex flex-col gap-2">
                {historico.pedidos.map((pedido) => (
                  <LinhaPedido key={pedido.id} pedido={pedido} />
                ))}
              </ul>
            )}
            <CarregarMais
              proximoCursor={historico.proximoCursor}
              acoes={acoes}
              buscarPagina={buscarPagina}
              juntar={juntarPaginas}
            />
          </div>
        )
      }
    </TelaDoPainel>
  );
}
