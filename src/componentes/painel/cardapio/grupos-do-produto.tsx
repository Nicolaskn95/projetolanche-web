'use client';

import { useId, useRef, useState } from 'react';

import { type GrupoOpcoes, MAXIMO_GRUPOS_POR_PRODUTO } from '@/contratos';
import { Botao } from '@/componentes/base/botao';
import { CampoSelecao } from '@/componentes/base/campo-selecao';
import { descreverRegraDoGrupo } from '@/utilitarios/grupos-do-cardapio';
import {
  comGrupoMovidoNoProduto,
  comGrupoNoProduto,
  gruposDoRascunho,
  gruposForaDoProduto,
  type ProdutoRascunho,
  semGrupoNoProduto,
} from '@/utilitarios/rascunho-produto';

import { BotaoLinha } from './botao-linha';
import { BotoesDeOrdem } from './botoes-de-ordem';

interface GrupoMovido {
  readonly grupoId: string;
  readonly deslocamento: -1 | 1;
}

interface PropriedadesGruposDoProduto {
  readonly rascunho: ProdutoRascunho;
  /** Todos os grupos de opções da loja. */
  readonly gruposOpcoes: readonly GrupoOpcoes[];
  readonly erro?: string;
  readonly aoMudar: (rascunho: ProdutoRascunho) => void;
}

/** A explicação do que impede escolher mais um grupo, ou nada quando ainda dá. */
function motivoSemEscolha(escolhidos: number, disponiveis: number, total: number): string | undefined {
  if (total === 0) {
    return 'Crie grupos na seção Grupos de opções para usá-los aqui.';
  }
  if (escolhidos >= MAXIMO_GRUPOS_POR_PRODUTO) {
    return `Até ${MAXIMO_GRUPOS_POR_PRODUTO} grupos por produto.`;
  }
  return disponiveis === 0 ? 'Todos os grupos de opções da loja já estão no produto.' : undefined;
}

interface PropriedadesLinhaGrupo {
  readonly grupo: GrupoOpcoes;
  readonly posicao: number;
  readonly total: number;
  readonly movida?: GrupoMovido;
  readonly aoMover: (deslocamento: -1 | 1) => void;
  readonly aoTirar: () => void;
}

/** Um grupo escolhido: a posição, o nome, a regra de escolha, mover e tirar do produto. */
function LinhaGrupo({ grupo, posicao, total, movida, aoMover, aoTirar }: PropriedadesLinhaGrupo) {
  return (
    <li aria-label={grupo.nome} className="flex items-center gap-3 rounded-xl border border-borda bg-fundo p-3">
      <span aria-hidden="true" className="w-5 shrink-0 text-center font-titulo font-bold tabular-nums">
        {posicao}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold break-words">{grupo.nome}</span>
        <span className="text-sm text-texto-suave">{descreverRegraDoGrupo(grupo)}</span>
      </span>
      <BotoesDeOrdem nome={grupo.nome} posicao={posicao} total={total} ocupado={false} movida={movida} aoMover={aoMover} />
      <BotaoLinha travado={false} aria-label={`Tirar ${grupo.nome} do produto`} onClick={aoTirar}>
        Tirar
      </BotaoLinha>
    </li>
  );
}

interface PropriedadesEscolhaDeGrupo {
  /** Os grupos que ainda podem entrar; nunca vazio. */
  readonly disponiveis: readonly GrupoOpcoes[];
  readonly travado: boolean;
  readonly aoAdicionar: (grupoId: string) => void;
}

/** A lista dos grupos que ainda podem entrar e o botão que põe o escolhido no fim. */
function EscolhaDeGrupo({ disponiveis, travado, aoAdicionar }: PropriedadesEscolhaDeGrupo) {
  const [escolhido, setEscolhido] = useState('');
  // O valor é sempre um grupo ainda disponível: o escolhido, ou o primeiro.
  const valor = disponiveis.some((grupo) => grupo.id === escolhido) ? escolhido : disponiveis[0].id;

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <CampoSelecao
        rotulo="Grupo para adicionar"
        nome="grupoParaAdicionar"
        value={valor}
        onChange={(evento) => setEscolhido(evento.target.value)}
        className="sm:min-w-64"
      >
        {disponiveis.map((grupo) => (
          <option key={grupo.id} value={grupo.id}>
            {grupo.nome}
          </option>
        ))}
      </CampoSelecao>
      <Botao variante="secundario" disabled={travado} onClick={() => aoAdicionar(valor)} className="min-h-12 text-sm">
        Adicionar grupo
      </Botao>
    </div>
  );
}

/**
 * Os grupos de opções do produto, na ordem em que o cliente os vê, e a escolha do próximo.
 * Cada grupo entra uma vez só, até `MAXIMO_GRUPOS_POR_PRODUTO`; a ordem da tela é a enviada.
 */
export function GruposDoProduto({ rascunho, gruposOpcoes, erro, aoMudar }: PropriedadesGruposDoProduto) {
  const idErro = useId();
  const conjunto = useRef<HTMLFieldSetElement>(null);
  const [movido, setMovido] = useState<GrupoMovido | null>(null);
  const escolhidos = gruposDoRascunho(rascunho, gruposOpcoes);
  const disponiveis = gruposForaDoProduto(rascunho, gruposOpcoes);
  const motivo = motivoSemEscolha(escolhidos.length, disponiveis.length, gruposOpcoes.length);

  function mover(grupoId: string, deslocamento: -1 | 1) {
    setMovido({ grupoId, deslocamento });
    aoMudar(comGrupoMovidoNoProduto(rascunho, grupoId, deslocamento));
  }

  function tirar(grupoId: string) {
    aoMudar(semGrupoNoProduto(rascunho, grupoId));
    conjunto.current?.focus();
  }

  return (
    <fieldset
      ref={conjunto}
      name="gruposOpcoesIds"
      tabIndex={-1}
      aria-describedby={erro ? idErro : undefined}
      className="flex flex-col gap-3 rounded-xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-texto"
    >
      <legend className="mb-1 text-sm font-semibold">Grupos de opções</legend>
      <p className="text-sm text-texto-suave">Grupos no produto, na ordem em que o cliente escolhe.</p>
      {escolhidos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-borda px-4 py-3 text-sm text-texto-suave">
          Nenhum grupo no produto.
        </p>
      ) : (
        <ol aria-label="Grupos no produto" className="flex flex-col gap-2">
          {escolhidos.map((grupo, indice) => (
            <LinhaGrupo
              key={grupo.id}
              grupo={grupo}
              posicao={indice + 1}
              total={escolhidos.length}
              movida={movido?.grupoId === grupo.id ? movido : undefined}
              aoMover={(deslocamento) => mover(grupo.id, deslocamento)}
              aoTirar={() => tirar(grupo.id)}
            />
          ))}
        </ol>
      )}
      {erro && (
        <p id={idErro} className="text-sm font-medium text-erro">
          {erro}
        </p>
      )}
      {disponiveis.length > 0 && (
        <EscolhaDeGrupo
          disponiveis={disponiveis}
          travado={motivo !== undefined}
          aoAdicionar={(grupoId) => aoMudar(comGrupoNoProduto(rascunho, grupoId))}
        />
      )}
      {motivo && <p className="text-sm text-texto-suave">{motivo}</p>}
    </fieldset>
  );
}
