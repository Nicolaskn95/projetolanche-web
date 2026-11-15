'use client';

import { useState } from 'react';

import { atualizarGrupoOpcoesEntradaSchema, type GrupoOpcoes, type Opcao } from '@/contratos';
import { useFocoDeVolta } from '@/ganchos/use-foco-de-volta';
import { atualizarGrupoOpcoes } from '@/servicos/cardapio.servico';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import {
  descreverRegraDoGrupo,
  descreverUsoDoGrupo,
  perguntaDeExclusao,
} from '@/utilitarios/grupos-do-cardapio';
import { juntarClasses } from '@/utilitarios/juntar-classes';

import { BotaoLinha } from './botao-linha';
import { ConfirmacaoExclusao } from './confirmacao-exclusao';
import { FormularioGrupoOpcoes } from './formulario-grupo-opcoes';

type Modo = 'vendo' | 'editando' | 'confirmando';

/** O botão que recebe o foco quando o cartão volta a mostrar o grupo. */
type BotaoDeVolta = 'editar' | 'excluir';

export interface PropriedadesCartaoGrupoOpcoes {
  readonly grupo: GrupoOpcoes;
  /** Outra ação da seção está em andamento. */
  readonly ocupado: boolean;
  readonly aoSalvar: (grupo: GrupoOpcoes) => void;
  readonly aoAlternarEsgotada: (grupo: GrupoOpcoes, opcao: Opcao) => void;
  /** Resolve com `true` se o grupo foi excluído. */
  readonly aoExcluir: (grupo: GrupoOpcoes) => Promise<boolean>;
}

interface PropriedadesLinhaOpcao {
  readonly opcao: Opcao;
  readonly ocupado: boolean;
  readonly aoAlternarEsgotada: () => void;
}

/** Uma opção do grupo: nome, quanto soma ao item, a marca de esgotada e o botão de esgotar ou repor. */
function LinhaOpcao({ opcao: { nome, precoAdicional, esgotada }, ocupado, aoAlternarEsgotada }: PropriedadesLinhaOpcao) {
  const acao = esgotada ? 'Repor' : 'Esgotar';
  return (
    <li aria-label={nome} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
      <p className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className={juntarClasses('font-semibold break-words', esgotada && 'text-texto-suave line-through')}>
          {nome}
        </span>
        <span className="text-sm text-texto-suave tabular-nums">
          {precoAdicional === 0 ? 'Sem custo' : `+ ${formatarCentavos(precoAdicional)}`}
        </span>
        {esgotada && (
          <span className="rounded-full border border-dashed border-texto-suave px-2.5 py-0.5 text-xs font-semibold text-texto-suave">
            Esgotada
          </span>
        )}
      </p>
      <BotaoLinha travado={ocupado} aria-label={`${acao} ${nome}`} onClick={aoAlternarEsgotada}>
        {acao}
      </BotaoLinha>
    </li>
  );
}

/**
 * Um grupo de opções na lista de gestão: nome, o que o cliente precisa escolher, em quantos
 * produtos ele está, e as opções. Editar e excluir acontecem no próprio cartão; ao voltar, o
 * foco volta ao botão que os abriu.
 */
export function CartaoGrupoOpcoes({ grupo, ocupado, aoSalvar, aoAlternarEsgotada, aoExcluir }: PropriedadesCartaoGrupoOpcoes) {
  const [modo, setModo] = useState<Modo>('vendo');
  const { marcar, refDeVolta } = useFocoDeVolta<BotaoDeVolta>();

  function voltar(botao: BotaoDeVolta) {
    marcar(botao);
    setModo('vendo');
  }

  async function confirmarExclusao() {
    if (!(await aoExcluir(grupo))) {
      voltar('excluir');
    }
  }

  if (modo === 'editando') {
    return (
      <li aria-label={grupo.nome} data-grupo="" className="rounded-xl border border-texto/40 bg-superficie p-4 md:p-6">
        <FormularioGrupoOpcoes
          titulo={`Editar ${grupo.nome}`}
          grupo={grupo}
          esquema={atualizarGrupoOpcoesEntradaSchema}
          salvar={(token, entrada) => atualizarGrupoOpcoes(token, grupo.id, entrada)}
          rotuloBotao="Salvar grupo"
          aoConcluir={(salvo) => {
            aoSalvar(salvo);
            voltar('editar');
          }}
          aoCancelar={() => voltar('editar')}
        />
      </li>
    );
  }

  return (
    <li aria-label={grupo.nome} data-grupo="" className="flex flex-col gap-4 rounded-xl border border-borda bg-superficie p-4 md:p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-titulo text-lg font-bold break-words">{grupo.nome}</h3>
          <p className="text-sm font-semibold">{descreverRegraDoGrupo(grupo)}</p>
          <p className="text-sm text-texto-suave">{descreverUsoDoGrupo(grupo.quantidadeProdutos)}</p>
        </div>
        {modo === 'vendo' && (
          <div className="grid shrink-0 grid-cols-2 gap-2 md:flex">
            <BotaoLinha
              ref={refDeVolta('editar')}
              travado={ocupado}
              aria-label={`Editar ${grupo.nome}`}
              onClick={() => setModo('editando')}
            >
              Editar
            </BotaoLinha>
            <BotaoLinha
              ref={refDeVolta('excluir')}
              travado={ocupado}
              aria-label={`Excluir ${grupo.nome}`}
              onClick={() => setModo('confirmando')}
            >
              Excluir
            </BotaoLinha>
          </div>
        )}
      </div>

      {modo === 'confirmando' && (
        <ConfirmacaoExclusao
          pergunta={perguntaDeExclusao(grupo)}
          ocupado={ocupado}
          aoConfirmar={() => void confirmarExclusao()}
          aoCancelar={() => voltar('excluir')}
          className="rounded-lg bg-erro-fundo p-3"
        />
      )}

      <ul className="flex flex-col divide-y divide-borda border-t border-borda pt-3">
        {grupo.opcoes.map((opcao) => (
          <LinhaOpcao
            key={opcao.id}
            opcao={opcao}
            ocupado={ocupado}
            aoAlternarEsgotada={() => aoAlternarEsgotada(grupo, opcao)}
          />
        ))}
      </ul>
    </li>
  );
}
