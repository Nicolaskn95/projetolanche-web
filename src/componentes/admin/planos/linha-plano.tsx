'use client';

import { useState } from 'react';

import type { Plano, SalvarPlanoEntrada } from '@/contratos';
import { BotaoLinha } from '@/componentes/painel/cardapio/botao-linha';
import { useFocoDeVolta } from '@/ganchos/use-foco-de-volta';
import { temCodigo } from '@/servicos/api/erro-api';
import { editarPlano } from '@/servicos/planos.servico';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { juntarClasses } from '@/utilitarios/juntar-classes';

import { FormularioPlano } from './formulario-plano';

interface PropriedadesLinhaPlano {
  readonly plano: Plano;
  /** Outra ação da lista está em andamento. */
  readonly ocupado: boolean;
  readonly aoAlterarAtivo: (plano: Plano) => void;
  readonly aoSalvar: (plano: Plano) => void;
  /** A edição achou que o plano não existe mais. */
  readonly aoNaoEncontrado: (erro: unknown) => void;
}

/**
 * Um plano na lista: nome, valor mensal e situação (RF31). Editar acontece na própria linha; ao
 * voltar, o foco volta ao botão Editar.
 */
export function LinhaPlano({ plano, ocupado, aoAlterarAtivo, aoSalvar, aoNaoEncontrado }: PropriedadesLinhaPlano) {
  const { nome, ativo } = plano;
  const [editando, setEditando] = useState(false);
  const { marcar, refDeVolta } = useFocoDeVolta<'editar'>();

  function voltar() {
    marcar('editar');
    setEditando(false);
  }

  /** Se o plano já não existe, a edição fecha e a tela relê a lista e mostra a mensagem. */
  function salvarEdicao(token: string, entrada: SalvarPlanoEntrada) {
    return editarPlano(token, plano.id, entrada).catch((erro: unknown) => {
      if (temCodigo(erro, 'PLANO_NAO_ENCONTRADO')) {
        voltar();
        aoNaoEncontrado(erro);
      }
      throw erro;
    });
  }

  if (editando) {
    return (
      <li aria-label={nome} className="rounded-xl border border-texto bg-superficie p-4">
        <FormularioPlano
          nome={`Editar ${nome}`}
          rotuloBotao="Salvar plano"
          plano={plano}
          salvar={salvarEdicao}
          focarAoAbrir
          aoConcluir={(salvo) => {
            aoSalvar(salvo);
            voltar();
          }}
        >
          <BotaoLinha travado={false} className="min-h-12" onClick={voltar}>
            Cancelar
          </BotaoLinha>
        </FormularioPlano>
      </li>
    );
  }

  return (
    <li
      aria-label={nome}
      className="flex flex-col gap-3 rounded-xl border border-borda bg-superficie p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <p className={juntarClasses('font-titulo text-xl font-bold break-words', !ativo && 'text-texto-suave')}>{nome}</p>
        <p className="text-2xl font-bold tabular-nums">
          {formatarCentavos(plano.valorMensal)}
          <span className="text-base font-normal text-texto-suave"> por mês</span>
        </p>
        <p
          className={juntarClasses(
            'self-start rounded-full border px-3 py-0.5 text-sm font-semibold',
            ativo ? 'border-texto' : 'border-borda text-texto-suave',
          )}
        >
          {ativo ? 'Ativo' : 'Inativo'}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <BotaoLinha ref={refDeVolta('editar')} travado={ocupado} aria-label={`Editar ${nome}`} onClick={() => setEditando(true)}>
          Editar
        </BotaoLinha>
        <BotaoLinha
          travado={ocupado}
          aria-label={`${ativo ? 'Desativar' : 'Ativar'} ${nome}`}
          onClick={() => aoAlterarAtivo(plano)}
        >
          {ativo ? 'Desativar' : 'Ativar'}
        </BotaoLinha>
      </div>
    </li>
  );
}
