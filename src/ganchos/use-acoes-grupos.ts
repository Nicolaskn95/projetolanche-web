'use client';

import type { CardapioPainel, GrupoOpcoes, Opcao } from '@/contratos';
import { definirOpcaoEsgotada, excluirGrupoOpcoes } from '@/servicos/cardapio.servico';
import { comGrupoSalvo, semGrupo } from '@/utilitarios/grupos-do-cardapio';

import { useAcaoPorVez } from './use-acao-por-vez';
import type { AcoesRecurso } from './use-recurso-da-sessao';

/**
 * Ações dos grupos de opções que não passam por formulário: esgotar ou repor uma opção e
 * excluir o grupo. Uma de cada vez, como nas categorias.
 */
export function useAcoesGrupos({ atualizar }: AcoesRecurso<CardapioPainel>) {
  const { executar, ...resto } = useAcaoPorVez();

  function alternarEsgotada(grupo: GrupoOpcoes, { id, nome, esgotada }: Opcao) {
    return executar(
      (token) => definirOpcaoEsgotada(token, grupo.id, id, { esgotada: !esgotada }),
      (salvo) => {
        atualizar((cardapio) => comGrupoSalvo(cardapio, salvo));
        return esgotada ? `${nome} voltou a ficar disponível.` : `${nome} está esgotada em todos os produtos.`;
      },
    );
  }

  function excluir({ id, nome }: GrupoOpcoes) {
    return executar(
      (token) => excluirGrupoOpcoes(token, id),
      () => {
        atualizar((cardapio) => semGrupo(cardapio, id));
        return `${nome} foi excluído.`;
      },
    );
  }

  return { ...resto, alternarEsgotada, excluir };
}
