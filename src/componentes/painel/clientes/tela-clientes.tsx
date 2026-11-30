'use client';

import Link from 'next/link';

import type { ClientePainel } from '@/contratos';
import { listarClientes } from '@/servicos/clientes.servico';
import { dataNaLoja } from '@/utilitarios/data-hora-loja';
import { formatarTelefone } from '@/utilitarios/formatar-contato';

import { criarTelaListaPaginada } from '../lista-paginada';
import { AvisoClientes } from './aviso-clientes';

const TITULO_LISTA = 'Clientes da loja';

const rotuloDePedidos = (total: number) => `${total} ${total === 1 ? 'pedido' : 'pedidos'}`;

function LinhaCliente({ cliente }: { readonly cliente: ClientePainel }) {
  return (
    <>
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
    </>
  );
}

const TEXTOS_TELA = {
  titulo: 'Clientes',
  descricao: 'Quem já pediu na loja, do pedido mais recente para o mais antigo. Abra um cliente para ver o histórico dele.',
  textoCarregando: 'Carregando os clientes…',
  tituloFalha: 'Não foi possível abrir os clientes',
} as const;

/** Clientes da loja (RF13): nome, WhatsApp, total de pedidos e último pedido; cada um abre o histórico. */
export const TelaClientes = criarTelaListaPaginada({
  ...TEXTOS_TELA,
  rotulo: TITULO_LISTA,
  vazio: { titulo: 'Nenhum cliente ainda.', texto: 'Os clientes aparecem aqui depois do primeiro pedido.' },
  espacamento: 'gap-2',
  campo: 'clientes',
  acima: <AvisoClientes />,
  buscar: listarClientes,
  renderizar: (cliente) => <LinhaCliente cliente={cliente} />,
});
