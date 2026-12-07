import { Botao } from '@/componentes/base/botao';
import { type PedidoPainel, ROTULOS_STATUS_PEDIDO } from '@/contratos';
import type { AvisoEstorno } from '@/ganchos/use-estornos-pix';
import type { EstadoRecurso } from '@/ganchos/use-recurso-da-sessao';
import { TEXTO_DADOS_CLIENTE_EXCLUIDOS } from '@/utilitarios/cliente-excluido';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { orientacaoDoEstorno, rotuloDoEstorno } from '@/utilitarios/estornos-pix';
import type { ListaEstornosPix } from '@/contratos';

import { ListaDoDia } from './lista-do-dia';

/** O aviso do resultado do estorno: some só quando o lojista fecha (E3-5 (b)). */
export function AvisosDeEstorno({
  avisos,
  aoFechar,
}: {
  readonly avisos: readonly AvisoEstorno[];
  readonly aoFechar: (texto: string) => void;
}) {
  return (
    <div role="status" className="flex flex-col gap-2 empty:hidden">
      {avisos.map(({ numero, texto, falhou }) => (
        <div
          key={texto}
          data-falhou={falhou}
          className="flex items-center justify-between gap-3 rounded-xl border border-borda bg-superficie px-4 py-3 text-sm font-semibold data-[falhou=true]:border-erro/40 data-[falhou=true]:bg-erro-fundo data-[falhou=true]:text-erro"
        >
          <p>{texto}</p>
          <Botao variante="secundario" onClick={() => aoFechar(texto)} aria-label={`Fechar aviso do pedido #${numero}`} className="min-h-10 shrink-0 px-4">
            Fechar
          </Botao>
        </div>
      ))}
    </div>
  );
}

/** Uma linha: o pedido, o status dele, a situação do estorno e, se falhou, o que fazer. */
function LinhaDeEstorno({ pedido }: { readonly pedido: PedidoPainel }) {
  const orientacao = orientacaoDoEstorno(pedido);
  return (
    <li className="flex flex-col gap-1 border-t border-borda px-4 py-3 first:border-t-0">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-titulo text-lg font-extrabold tabular-nums">#{pedido.numero}</span>
        <span className="min-w-0 flex-1 font-semibold break-words">{pedido.cliente === null ? TEXTO_DADOS_CLIENTE_EXCLUIDOS : pedido.cliente.nome}</span>
        <span className="font-semibold tabular-nums">{formatarCentavos(pedido.total)}</span>
      </div>
      <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
        <span className="text-texto-suave">{ROTULOS_STATUS_PEDIDO[pedido.status]}</span>
        <span
          data-falhou={orientacao !== null}
          className="font-semibold data-[falhou=true]:text-erro"
        >
          {rotuloDoEstorno(pedido)}
        </span>
      </p>
      {orientacao !== null && <p className="text-sm font-semibold text-erro">{orientacao}</p>}
    </li>
  );
}

type PropriedadesEstornos = { readonly estado: EstadoRecurso<ListaEstornosPix>; readonly aoTentarDeNovo: () => void };

const TEXTOS = {
  carregando: 'Carregando os estornos…',
  falha: 'Não foi possível abrir os estornos de hoje.',
  vazia: 'Nenhum estorno hoje.',
} as const;

/**
 * "Estornos de hoje" (RF26, E3-5 (b)): o botão com a quantidade abre um modal com os PIX
 * estornados na recusa ou no cancelamento, para o lojista ver o resultado depois que o pedido
 * sai das colunas. Se a lista não abrir, o Kanban segue funcionando.
 */
export function EstornosDeHoje(props: PropriedadesEstornos) {
  return (
    <ListaDoDia
      {...props}
      titulo="Estornos de hoje"
      textos={TEXTOS}
      quantidade={(lista) => lista.pedidos.length}
      linhas={(lista) => lista.pedidos.map((pedido) => <LinhaDeEstorno key={pedido.id} pedido={pedido} />)}
    />
  );
}
