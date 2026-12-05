import type { CSSProperties } from 'react';

import { CabecalhoEstilizado } from '@/componentes/cardapio/cabecalho-estilizado';
import { variaveisTema } from '@/tema/contraste';
import { classePadraoFundo } from '@/tema/padroes-fundo';
import { formatarCentavos } from '@/utilitarios/dinheiro';

import {
  CLASSE_POR_COR,
  type ConfiguracaoCardapioPrevia,
  gerarSlugPrevia,
  ID_ITEM_ESGOTAVEL,
  ITENS_SIMULADOR,
  type ItemSimulador,
  nomeExibidoPrevia,
} from './dados-simulador';

interface PropriedadesPreviaCelular {
  readonly config: ConfiguracaoCardapioPrevia;
  readonly totalItens: number;
  readonly totalCentavos: number;
  readonly aoAdicionarItem: (item: ItemSimulador) => void;
  readonly aoLimparCarrinho: () => void;
}

function textoQuantidadeItens(totalItens: number): string {
  return totalItens === 1 ? '1 item' : `${totalItens} itens`;
}

function LinhaItemPrevia({
  item,
  esgotado,
  aberta,
  aoAdicionarItem,
}: {
  readonly item: ItemSimulador;
  readonly esgotado: boolean;
  readonly aberta: boolean;
  readonly aoAdicionarItem: (item: ItemSimulador) => void;
}) {
  return (
    <li className="flex items-center justify-between gap-2 rounded-xl border border-borda bg-superficie p-2.5 text-texto">
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold">{item.nome}</p>
        <p className="truncate text-[11px] text-texto-suave">{item.descricao}</p>
        <p className="mt-0.5 text-xs font-semibold tabular-nums">
          {formatarCentavos(item.precoCentavos)}
        </p>
      </div>
      {esgotado ? (
        <span className="shrink-0 rounded-full bg-borda/60 px-2.5 py-1 text-[11px] font-semibold text-texto-suave">
          Esgotado
        </span>
      ) : (
        <button
          type="button"
          disabled={!aberta}
          onClick={() => aoAdicionarItem(item)}
          className="shrink-0 cursor-pointer rounded-full bg-principal px-3 py-1.5 text-xs font-bold text-principal-contraste transition hover:brightness-95 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto disabled:cursor-not-allowed disabled:opacity-45"
        >
          Adicionar
        </button>
      )}
    </li>
  );
}

/** Prévia ao vivo do cardápio no formato de celular, com a fachada e o toldo do PagMenu. */
export function PreviaCelularSimulador({
  config,
  totalItens,
  totalCentavos,
  aoAdicionarItem,
  aoLimparCarrinho,
}: PropriedadesPreviaCelular) {
  const nome = nomeExibidoPrevia(config.nome);
  const slug = gerarSlugPrevia(config.nome);
  const classeCor = config.corCustomizada === null ? CLASSE_POR_COR[config.corId] : '';
  const estiloCor =
    config.corCustomizada === null
      ? undefined
      : (variaveisTema(config.corCustomizada) as CSSProperties);

  return (
    <div className="relative mx-auto w-full max-w-xs">
      <span
        aria-hidden="true"
        className="absolute top-24 -left-[3px] h-7 w-[3px] rounded-l-sm bg-neutral-700"
      />
      <span
        aria-hidden="true"
        className="absolute top-36 -left-[3px] h-12 w-[3px] rounded-l-sm bg-neutral-700"
      />
      <span
        aria-hidden="true"
        className="absolute top-52 -left-[3px] h-12 w-[3px] rounded-l-sm bg-neutral-700"
      />
      <span
        aria-hidden="true"
        className="absolute top-40 -right-[3px] h-16 w-[3px] rounded-r-sm bg-neutral-700"
      />

      <div className="rounded-[3rem] bg-neutral-900 p-2.5 shadow-2xl ring-1 ring-neutral-600">
        <div
          data-previa-cardapio
          style={estiloCor}
          className={`${classeCor} relative flex min-h-[34rem] w-full flex-col overflow-hidden rounded-[2.4rem] bg-fundo text-texto`}
        >
          <div className="relative flex items-center justify-between bg-superficie px-6 pt-3 pb-1 text-[11px] font-semibold text-texto">
            <span className="tabular-nums">9:41</span>
            <span
              aria-hidden="true"
              className="absolute top-2 left-1/2 h-6 w-24 -translate-x-1/2 rounded-full bg-black"
            />
            <span aria-hidden="true" className="flex items-center gap-1">
              <svg viewBox="0 0 18 12" className="h-2.5 w-auto fill-current">
                <rect x="0" y="8" width="3" height="4" rx="1" />
                <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
                <rect x="10" y="3" width="3" height="9" rx="1" />
                <rect x="15" y="0" width="3" height="12" rx="1" />
              </svg>
              <svg viewBox="0 0 26 12" className="h-2.5 w-auto">
                <rect
                  x="0.5"
                  y="0.5"
                  width="22"
                  height="11"
                  rx="3"
                  className="fill-none stroke-current"
                  opacity="0.5"
                />
                <rect x="2" y="2" width="17" height="8" rx="2" className="fill-current" />
                <rect
                  x="23.5"
                  y="4"
                  width="2"
                  height="4"
                  rx="1"
                  className="fill-current"
                  opacity="0.5"
                />
              </svg>
            </span>
          </div>

          <div className="border-b border-borda bg-superficie px-3 pt-1 pb-2 text-center text-[11px] font-medium text-texto-suave">
            <span className="mx-auto block max-w-[85%] truncate rounded-full bg-fundo px-3 py-1">
              pagmenu.com.br/{slug}
            </span>
          </div>

          <CabecalhoEstilizado
            estilo={config.estiloCabecalho}
            escala="previa"
            nome={nome}
            situacao={config.aberta ? 'Aberta agora' : 'Pedidos pausados'}
            logoUrl={null}
            inicialSemLogo
            capaUrl={null}
            padraoFundo={config.padraoFundo}
          />

          <div
            className={`flex flex-1 flex-col gap-3 px-3 pt-2 pb-3 ${classePadraoFundo(config.padraoFundo)}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-borda bg-superficie px-3 py-2 text-[11px] font-semibold text-texto-suave">
              <span>Entrega em {config.tempoEntregaMinutos} min</span>
              <span>
                {config.pedidoMinimoCentavos !== 0
                  ? `Mínimo ${formatarCentavos(config.pedidoMinimoCentavos)}`
                  : 'Sem mínimo'}
              </span>
            </div>

            <ul className="flex flex-col gap-2">
              {ITENS_SIMULADOR.map((item) => (
                <LinhaItemPrevia
                  key={item.id}
                  item={item}
                  esgotado={config.itemEsgotado && item.id === ID_ITEM_ESGOTAVEL}
                  aberta={config.aberta}
                  aoAdicionarItem={aoAdicionarItem}
                />
              ))}
            </ul>

            {totalItens > 0 && (
              <div className="mt-auto flex items-center justify-between gap-2 rounded-full bg-principal px-3.5 py-2 text-xs font-bold text-principal-contraste">
                <span className="truncate">
                  Ver carrinho · {textoQuantidadeItens(totalItens)} ·{' '}
                  {formatarCentavos(totalCentavos)}
                </span>
                <button
                  type="button"
                  onClick={aoLimparCarrinho}
                  className="shrink-0 cursor-pointer rounded-full bg-principal-contraste/20 px-2 py-0.5 text-[11px] font-semibold hover:bg-principal-contraste/30 focus-visible:outline-2 focus-visible:outline-principal-contraste"
                >
                  Limpar
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-center pt-1 pb-2">
            <span aria-hidden="true" className="h-1 w-28 rounded-full bg-texto/80" />
          </div>
        </div>
      </div>
    </div>
  );
}
