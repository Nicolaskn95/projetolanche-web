'use client';

import Link from 'next/link';

import type { ClientePainel, ListaClientes } from '@/contratos';
import { listarClientes } from '@/servicos/clientes.servico';
import { dataNaLoja } from '@/utilitarios/data-hora-loja';
import { formatarTelefone } from '@/utilitarios/formatar-contato';

import { ListaVazia } from '../cardapio/secao-cardapio';
import { TelaDoPainel } from '../tela-do-painel';
import { CarregarMais } from './carregar-mais';

const TITULO_LISTA = 'Clientes da loja';

const rotuloDePedidos = (total: number) => `${total} ${total === 1 ? 'pedido' : 'pedidos'}`;

function LinhaCliente({ cliente }: { readonly cliente: ClientePainel }) {
  return (
    <li>
      <Link
        href={`/painel/clientes/${cliente.id}`}
        className="grid gap-x-6 gap-y-1 rounded-xl border border-borda bg-superficie p-4 transition-colors hover:border-texto-suave hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:px-6"
      >
        <span className="flex min-w-0 flex-col">
          <span className="font-titulo text-lg font-bold break-words">{cliente.nome}</span>
          <span className="tabular-nums text-texto-suave">{formatarTelefone(cliente.whatsapp)}</span>
        </span>
        <span className="flex flex-col text-sm text-texto-suave md:items-end">
          <span className="font-semibold text-texto">{rotuloDePedidos(cliente.totalPedidos)}</span>
          <span>Último pedido em {dataNaLoja(cliente.ultimoPedidoEm)}</span>
        </span>
      </Link>
    </li>
  );
}

function juntarPaginas(atual: ListaClientes, pagina: ListaClientes): ListaClientes {
  return { clientes: [...atual.clientes, ...pagina.clientes], proximoCursor: pagina.proximoCursor };
}

const TEXTOS_TELA = {
  titulo: 'Clientes',
  descricao: 'Quem já pediu na loja, do pedido mais recente para o mais antigo. Abra um cliente para ver o histórico dele.',
  textoCarregando: 'Carregando os clientes…',
  tituloFalha: 'Não foi possível abrir os clientes',
} as const;

/** Clientes da loja (RF13): nome, WhatsApp, total de pedidos e último pedido; cada um abre o histórico. */
export function TelaClientes() {
  return (
    <TelaDoPainel {...TEXTOS_TELA} buscar={listarClientes}>
      {(lista, acoes) => (
        <div className="flex flex-col gap-5">
          {lista.clientes.length === 0 ? (
            <ListaVazia
              titulo="Nenhum cliente ainda."
              texto="Os clientes aparecem aqui depois do primeiro pedido."
            />
          ) : (
            <ul aria-label={TITULO_LISTA} className="flex flex-col gap-2">
              {lista.clientes.map((cliente) => (
                <LinhaCliente key={cliente.id} cliente={cliente} />
              ))}
            </ul>
          )}
          <CarregarMais
            proximoCursor={lista.proximoCursor}
            acoes={acoes}
            buscarPagina={listarClientes}
            juntar={juntarPaginas}
          />
        </div>
      )}
    </TelaDoPainel>
  );
}
