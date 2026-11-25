'use client';

import type { Entregador } from '@/contratos';
import { formatarTelefone } from '@/utilitarios/formatar-contato';
import { juntarClasses } from '@/utilitarios/juntar-classes';

import { BotaoLinha } from '../cardapio/botao-linha';

interface PropriedadesLinhaEntregador {
  readonly entregador: Entregador;
  /** Outra ação da lista está em andamento. */
  readonly ocupado: boolean;
  readonly aoAlterarAtivo: (entregador: Entregador) => void;
}

/** Um entregador na lista: nome, WhatsApp formatado, situação e o botão que a troca. */
export function LinhaEntregador({ entregador, ocupado, aoAlterarAtivo }: PropriedadesLinhaEntregador) {
  const { nome, whatsapp, ativo } = entregador;
  return (
    <li
      aria-label={nome}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 rounded-xl border border-borda bg-superficie p-4 md:grid-cols-[minmax(0,1fr)_auto_auto]"
    >
      <div className="min-w-0">
        <p className={juntarClasses('text-lg font-semibold break-words', !ativo && 'text-texto-suave')}>{nome}</p>
        <p className="text-sm tabular-nums text-texto-suave">{formatarTelefone(whatsapp)}</p>
      </div>
      <p
        className={juntarClasses(
          'rounded-full border px-3 py-1 text-sm font-semibold',
          ativo ? 'border-texto' : 'border-borda text-texto-suave',
        )}
      >
        {ativo ? 'Ativo' : 'Inativo'}
      </p>
      <BotaoLinha
        travado={ocupado}
        aria-label={`${ativo ? 'Desativar' : 'Ativar'} ${nome}`}
        className="col-span-full md:col-span-1"
        onClick={() => aoAlterarAtivo(entregador)}
      >
        {ativo ? 'Desativar' : 'Ativar'}
      </BotaoLinha>
    </li>
  );
}
