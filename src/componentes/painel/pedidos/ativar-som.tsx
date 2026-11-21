import { Botao } from '@/componentes/base/botao';

/**
 * O convite para liberar o alerta de pedido novo (RF09). O navegador não toca som antes de um
 * gesto do usuário; o aviso fica no alto do Kanban, na cor da coluna Novo, até esse gesto.
 */
export function AtivarSom({ aoAtivar }: { readonly aoAtivar: () => void }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-alerta/40 bg-alerta-fundo p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="font-semibold text-alerta">O alerta de pedido novo só toca depois de um toque na tela.</p>
      <Botao variante="secundario" onClick={aoAtivar} className="shrink-0">
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 fill-current">
          <path d="M9.4 3.2a.75.75 0 0 1 1.1.66v12.28a.75.75 0 0 1-1.1.66L5.3 14H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h2.3l4.1-2.8Z" />
          <path d="M13.5 6.3a.75.75 0 0 1 1.06.04 5.5 5.5 0 0 1 0 7.32.75.75 0 1 1-1.1-1.02 4 4 0 0 0 0-5.28.75.75 0 0 1 .04-1.06Z" />
        </svg>
        Ativar som
      </Botao>
    </div>
  );
}
