import type { CSSProperties } from 'react';

import { variaveisTema } from '@/tema/contraste';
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
    <div
      data-previa-cardapio
      style={estiloCor}
      className={`${classeCor} mx-auto flex w-full max-w-xs flex-col overflow-hidden rounded-[2rem] border-4 border-white/20 bg-fundo text-texto shadow-2xl`}
    >
      <div className="border-b border-borda bg-superficie px-3 py-2 text-center text-[11px] font-medium text-texto-suave">
        <span className="block truncate">pagmenu.com.br/{slug}</span>
      </div>

      <div className="borda-toldo bg-principal px-4 pt-5 pb-4 text-principal-contraste transition-colors">
        <div className="flex items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-base font-extrabold text-site-indigo shadow-xs">
            <span aria-hidden="true">{nome.charAt(0).toUpperCase()}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-titulo text-base leading-tight font-extrabold">{nome}</p>
            <p className="mt-1 inline-block rounded-full bg-principal-contraste/15 px-2.5 py-0.5 text-[11px] font-semibold">
              {config.aberta ? 'Aberta agora' : 'Pedidos pausados'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 px-3 pt-2 pb-3">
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
              Ver carrinho · {textoQuantidadeItens(totalItens)} · {formatarCentavos(totalCentavos)}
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
    </div>
  );
}
