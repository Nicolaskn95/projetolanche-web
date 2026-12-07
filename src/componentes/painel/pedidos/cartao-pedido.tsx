'use client';

import { type ReactNode, useState } from 'react';

import { Botao } from '@/componentes/base/botao';
import { ItemDaComanda } from '@/componentes/acompanhamento/comanda-do-pedido';
import {
  type AvancarStatusPedidoEntrada,
  type EnderecoEntrega,
  type MotivoPedidoEntrada,
  type PedidoPainel,
  ROTULOS_STATUS_PEDIDO,
} from '@/contratos';
import type { Encerramento } from '@/ganchos/use-acoes-pedidos';
import { TEXTO_DADOS_CLIENTE_EXCLUIDOS } from '@/utilitarios/cliente-excluido';
import { horaNaLoja } from '@/utilitarios/data-hora-loja';
import { juntarClasses } from '@/utilitarios/juntar-classes';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { formatarTelefone } from '@/utilitarios/formatar-contato';
import { type SituacaoDoAceite } from '@/utilitarios/prazo-aceite';
import { entradaDoAvanco, exigeEscolhaDeEntregador, pagamentoParaLer, ruaDoEndereco, temPixPago } from '@/utilitarios/pedidos-kanban';

import { BotaoLinha } from '../cardapio/botao-linha';
import { DialogoDespacho } from './dialogo-despacho';
import { DialogoMotivo } from './dialogo-motivo';

interface PropriedadesCartaoPedido {
  readonly pedido: PedidoPainel;
  /** A faixa do prazo de aceite (item 14): só os cartões da coluna Novo saem da faixa normal. */
  readonly aceite: SituacaoDoAceite;
  /** Outra ação do Kanban está em andamento: os botões ficam travados. */
  readonly ocupado: boolean;
  /** Erro da última ação do Kanban, para o diálogo do motivo. */
  readonly erro: string | undefined;
  /** O cartão recebe o foco ao aparecer (ele acabou de mudar de coluna). */
  readonly focar: boolean;
  readonly aoAvancar: (
    entrada: AvancarStatusPedidoEntrada,
    aoFalharLocal?: (erro: unknown) => boolean,
  ) => Promise<boolean>;
  readonly aoEncerrar: (tipo: Encerramento, entrada: MotivoPedidoEntrada) => void;
}

/** Colunas estreitas (1280 px): cantos menos arredondados e rótulo que quebra em até 2 linhas sem virar uma pílula torta. */
const ESTILO_BOTAO_CARTAO = 'rounded-xl! px-1.5 py-2 text-center text-sm leading-snug xl:px-1';

/** No celular, a ação de avançar é a ação rápida: alvo de toque grande, de largura cheia. */
const ESTILO_ACAO_RAPIDA = 'max-md:min-h-14 max-md:text-base max-md:font-extrabold';

function focarAoAparecer(elemento: HTMLElement | null) {
  elemento?.focus();
}

/** Uma parte do cartão, separada da anterior por um tracejado, como numa comanda. */
function Parte({ children }: { readonly children: ReactNode }) {
  return <div className="flex flex-col gap-0.5 border-t border-dashed border-borda pt-3 text-sm">{children}</div>;
}

function Entrega({
  tipo,
  endereco,
  entregador,
}: {
  readonly tipo: PedidoPainel['tipo'];
  readonly endereco: EnderecoEntrega | null;
  readonly entregador: PedidoPainel['entregador'];
}) {
  return (
    <>
      {endereco === null ? (
        // Delivery sem endereço: os dados do cliente foram excluídos (RNF09), então não há bloco de endereço.
        tipo === 'retirada' && <p className="font-semibold">Retirada na loja</p>
      ) : (
        <>
          <p className="font-semibold break-words">{ruaDoEndereco(endereco)}</p>
          <p className="break-words">
            {endereco.bairro}, {endereco.cidade}
          </p>
          {endereco.pontoReferencia !== null && (
            <p className="break-words text-texto-suave">Ref.: {endereco.pontoReferencia}</p>
          )}
        </>
      )}
      {entregador !== null && <p className="mt-1 font-semibold break-words">Entregador: {entregador.nome}</p>}
    </>
  );
}

interface PropriedadesAcoesCartao {
  readonly pedido: PedidoPainel;
  readonly ocupado: boolean;
  readonly erro: string | undefined;
  readonly aoAvancar: PropriedadesCartaoPedido['aoAvancar'];
  readonly aoEncerrar: PropriedadesCartaoPedido['aoEncerrar'];
}

/** Os botões de ação do cartão (avançar, recusar e cancelar) e os diálogos que eles abrem. */
function AcoesCartao({ pedido, ocupado, erro, aoAvancar, aoEncerrar }: PropriedadesAcoesCartao) {
  const [encerrando, setEncerrando] = useState<Encerramento | null>(null);
  const [despachando, setDespachando] = useState(false);
  const avanco = entradaDoAvanco(pedido.acoes);

  return (
    <>
      {/* Sem ação nenhuma (ex: concluído), a caixa vazia não ocupa espaço. */}
      <div className="flex flex-col gap-2 empty:hidden">
        {avanco !== null && (
          <Botao
            disabled={ocupado}
            onClick={() => (exigeEscolhaDeEntregador(pedido) ? setDespachando(true) : void aoAvancar(avanco))}
            className={juntarClasses(ESTILO_BOTAO_CARTAO, ESTILO_ACAO_RAPIDA)}
          >
            Marcar como {ROTULOS_STATUS_PEDIDO[avanco.status]}
          </Botao>
        )}
        {pedido.acoes.podeRecusar && (
          <BotaoLinha travado={ocupado} className={ESTILO_BOTAO_CARTAO} onClick={() => setEncerrando('recusa')}>
            Recusar
          </BotaoLinha>
        )}
        {pedido.acoes.podeCancelar && (
          <BotaoLinha travado={ocupado} className={ESTILO_BOTAO_CARTAO} onClick={() => setEncerrando('cancelamento')}>
            Cancelar
          </BotaoLinha>
        )}
      </div>

      {despachando && (
        <DialogoDespacho
          numero={pedido.numero}
          ocupado={ocupado}
          aoConfirmar={(entregadorId, aoFalharLocal) =>
            aoAvancar({ status: 'saiu_para_entrega', entregadorId }, aoFalharLocal)
          }
          aoFechar={() => setDespachando(false)}
        />
      )}

      {encerrando !== null && (
        <DialogoMotivo
          numero={pedido.numero}
          tipo={encerrando}
          comEstorno={temPixPago(pedido)}
          ocupado={ocupado}
          erro={erro}
          aoEnviar={(entrada) => aoEncerrar(encerrando, entrada)}
          aoFechar={() => setEncerrando(null)}
        />
      )}
    </>
  );
}

/**
 * Um pedido no Kanban, com o que o RF09 pede para preparar e entregar sem abrir nada: número,
 * cliente, itens com observações, endereço ou Retirada, entregador atribuído (RF28), pagamento e
 * troco ("troco para" e a levar), hora do pedido e o total. Os botões saem de `acoes`, calculadas
 * no servidor (seção 5.1); recusar e cancelar pedem o motivo (RF26).
 */
export function CartaoPedido({ pedido, aceite, ocupado, erro, focar, aoAvancar, aoEncerrar }: PropriedadesCartaoPedido) {
  const pagamento = pagamentoParaLer(pedido.pagamento);
  const nome = `Pedido #${pedido.numero}`;

  return (
    <li
      ref={focar ? focarAoAparecer : undefined}
      tabIndex={-1}
      aria-label={nome}
      data-faixa={aceite.faixa}
      className="flex flex-col gap-3 rounded-xl border border-borda bg-superficie p-4 shadow-xs focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto data-[faixa=amarelo]:border-2 data-[faixa=amarelo]:border-alerta data-[faixa=amarelo]:bg-alerta-fundo data-[faixa=amarelo]:motion-safe:animate-pulsar-borda data-[faixa=vermelho]:border-2 data-[faixa=vermelho]:border-erro data-[faixa=vermelho]:bg-erro-fundo"
    >
      {aceite.aviso !== null && (
        <p data-aviso-aceite data-faixa={aceite.faixa} className="text-sm font-extrabold break-words text-alerta data-[faixa=vermelho]:text-erro">
          {aceite.aviso}
        </p>
      )}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="flex items-baseline gap-2">
          <span className="font-titulo text-2xl font-extrabold tabular-nums">#{pedido.numero}</span>
          <time dateTime={pedido.criadoEm} className="text-sm font-semibold text-texto-suave tabular-nums">
            {horaNaLoja(pedido.criadoEm)}
          </time>
        </p>
        <p className="text-sm font-semibold text-texto-suave">{pedido.tipo === 'delivery' ? 'Delivery' : 'Retirada'}</p>
      </div>
      <div className="text-sm">
        {pedido.cliente === null ? (
          <p className="text-base font-semibold text-texto-suave">{TEXTO_DADOS_CLIENTE_EXCLUIDOS}</p>
        ) : (
          <>
            <p className="text-base font-semibold break-words">{pedido.cliente.nome}</p>
            <p className="text-texto-suave tabular-nums">{formatarTelefone(pedido.cliente.whatsapp)}</p>
          </>
        )}
      </div>
      <Parte>
        <ul className="flex flex-col gap-2 text-base">
          {pedido.itens.map((item, indice) => (
            <ItemDaComanda key={`${item.produtoId}-${indice}`} item={item} />
          ))}
        </ul>
      </Parte>
      <Parte>
        <Entrega tipo={pedido.tipo} endereco={pedido.endereco} entregador={pedido.entregador} />
      </Parte>
      <Parte>
        <p className="font-semibold">{pagamento.forma}</p>
        <p className="font-titulo text-lg font-extrabold tabular-nums">Total {formatarCentavos(pedido.total)}</p>
        {pagamento.trocoPara !== null && <p>{pagamento.trocoPara}</p>}
        {pagamento.troco !== null && <p>{pagamento.troco}</p>}
      </Parte>

      <AcoesCartao
        pedido={pedido}
        ocupado={ocupado}
        erro={erro}
        aoAvancar={aoAvancar}
        aoEncerrar={aoEncerrar}
      />
    </li>
  );
}
