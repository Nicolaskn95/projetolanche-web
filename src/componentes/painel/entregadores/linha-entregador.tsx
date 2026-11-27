'use client';

import { useState } from 'react';

import type { Entregador, SalvarEntregadorEntrada } from '@/contratos';
import { useFocoDeVolta } from '@/ganchos/use-foco-de-volta';
import { temCodigo } from '@/servicos/api/erro-api';
import { editarEntregador } from '@/servicos/entregadores.servico';
import { formatarTelefone } from '@/utilitarios/formatar-contato';
import { juntarClasses } from '@/utilitarios/juntar-classes';

import { BotaoLinha } from '../cardapio/botao-linha';
import { FormularioEntregador } from './formulario-entregador';

interface PropriedadesLinhaEntregador {
  readonly entregador: Entregador;
  /** Outra ação da lista está em andamento. */
  readonly ocupado: boolean;
  readonly aoAlterarAtivo: (entregador: Entregador) => void;
  readonly aoSalvar: (entregador: Entregador) => void;
  /** A edição achou que o entregador não existe mais. */
  readonly aoNaoEncontrado: (erro: unknown) => void;
}

/**
 * Um entregador na lista: nome, WhatsApp formatado, situação e os botões. Editar acontece na própria
 * linha (RF28); ao voltar, o foco volta ao botão que a abriu. Não há botão de excluir (E4-3 a).
 */
export function LinhaEntregador({
  entregador,
  ocupado,
  aoAlterarAtivo,
  aoSalvar,
  aoNaoEncontrado,
}: PropriedadesLinhaEntregador) {
  const { nome, whatsapp, ativo } = entregador;
  const [editando, setEditando] = useState(false);
  const { marcar, refDeVolta } = useFocoDeVolta<'editar'>();

  function fechar() {
    marcar('editar');
    setEditando(false);
  }

  /** Se o entregador já não existe, a edição fecha e a tela relê a lista e mostra a mensagem. */
  function salvarEdicao(token: string, entrada: SalvarEntregadorEntrada) {
    return editarEntregador(token, entregador.id, entrada).catch((erro: unknown) => {
      if (temCodigo(erro, 'ENTREGADOR_NAO_ENCONTRADO')) {
        fechar();
        aoNaoEncontrado(erro);
      }
      throw erro;
    });
  }

  if (editando) {
    return (
      <li aria-label={nome} className="rounded-xl border border-texto bg-superficie p-4">
        <FormularioEntregador
          nome={`Editar ${nome}`}
          rotuloBotao="Salvar entregador"
          entregador={entregador}
          salvar={salvarEdicao}
          focarAoAbrir
          aoConcluir={(salvo) => {
            aoSalvar(salvo);
            fechar();
          }}
        >
          <BotaoLinha travado={false} className="min-h-12" onClick={fechar}>
            Cancelar
          </BotaoLinha>
        </FormularioEntregador>
      </li>
    );
  }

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
      <div className="col-span-full grid grid-cols-2 gap-2 md:col-span-1 md:flex">
        <BotaoLinha
          ref={refDeVolta('editar')}
          travado={ocupado}
          aria-label={`Editar ${nome}`}
          onClick={() => setEditando(true)}
        >
          Editar
        </BotaoLinha>
        <BotaoLinha
          travado={ocupado}
          aria-label={`${ativo ? 'Desativar' : 'Ativar'} ${nome}`}
          onClick={() => aoAlterarAtivo(entregador)}
        >
          {ativo ? 'Desativar' : 'Ativar'}
        </BotaoLinha>
      </div>
    </li>
  );
}
