'use client';

import { useEffect, useRef, useState } from 'react';

import type { Categoria } from '@/contratos';
import type { CategoriaMovida } from '@/ganchos/use-acoes-categorias';
import { atualizarCategoria } from '@/servicos/cardapio.servico';
import { juntarClasses } from '@/utilitarios/juntar-classes';

import { BotaoLinha } from './botao-linha';
import { FormularioNomeCategoria } from './formulario-nome-categoria';

type Modo = 'vendo' | 'renomeando' | 'confirmando';

/** O botão que recebe o foco quando a linha volta a mostrar a categoria. */
type BotaoDeVolta = 'renomear' | 'excluir';

export interface PropriedadesLinhaCategoria {
  readonly categoria: Categoria;
  /** Posição na lista, começando em 1, e o total de categorias. */
  readonly posicao: number;
  readonly total: number;
  /** Outra ação da lista está em andamento. */
  readonly ocupado: boolean;
  /** Presente quando esta categoria acabou de ser movida. */
  readonly movida?: CategoriaMovida;
  readonly aoRenomear: (categoria: Categoria) => void;
  readonly aoAlternarAtiva: (categoria: Categoria) => void;
  readonly aoMover: (categoria: Categoria, deslocamento: -1 | 1) => void;
  /** Resolve com `true` se a categoria foi excluída. */
  readonly aoExcluir: (categoria: Categoria) => Promise<boolean>;
}

/** O nome e, se a categoria está pausada, a marca que diz isso. */
function NomeCategoria({ nome, ativa }: Pick<Categoria, 'nome' | 'ativa'>) {
  return (
    <p className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      <span className={juntarClasses('text-lg font-semibold break-words', !ativa && 'text-texto-suave')}>
        {nome}
      </span>
      {!ativa && (
        <span className="rounded-full border border-dashed border-texto-suave px-2.5 py-0.5 text-xs font-semibold text-texto-suave">
          Pausada
        </span>
      )}
    </p>
  );
}

function Seta({ sentido }: { readonly sentido: 'cima' | 'baixo' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0 fill-none stroke-current stroke-2">
      <path d={sentido === 'cima' ? 'M5 12.5 10 7.5l5 5' : 'M5 7.5l5 5 5-5'} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface PropriedadesConfirmacao {
  readonly ocupado: boolean;
  readonly aoConfirmar: () => void;
  readonly aoCancelar: () => void;
}

/** A pergunta antes de excluir, com o foco em "Cancelar", a resposta segura. */
function ConfirmacaoExclusao({ ocupado, aoConfirmar, aoCancelar }: PropriedadesConfirmacao) {
  return (
    <div className="col-span-2 flex flex-wrap items-center gap-2">
      <p className="text-sm font-semibold text-erro">Excluir esta categoria?</p>
      <BotaoLinha
        travado={ocupado}
        variante="perigo"
        onClick={aoConfirmar}
      >
        Confirmar exclusão
      </BotaoLinha>
      <BotaoLinha travado={false} autoFocus onClick={aoCancelar}>
        Cancelar
      </BotaoLinha>
    </div>
  );
}

interface PropriedadesAcoesCategoria
  extends Pick<PropriedadesLinhaCategoria, 'categoria' | 'posicao' | 'total' | 'ocupado' | 'movida'> {
  readonly aoMover: (deslocamento: -1 | 1) => void;
  readonly aoAlternarAtiva: () => void;
  readonly aoAbrirRenomear: () => void;
  readonly aoAbrirExclusao: () => void;
  /** Ref de cada botão que abre um modo da linha, para receber o foco quando ela volta. */
  readonly refDeVolta: (botao: BotaoDeVolta) => (elemento: HTMLButtonElement | null) => void;
}

/** Os botões da categoria: subir, descer, renomear, pausar ou retomar, e excluir. */
function AcoesCategoria({
  categoria: { nome, ativa },
  posicao,
  total,
  ocupado,
  movida,
  aoMover,
  aoAlternarAtiva,
  aoAbrirRenomear,
  aoAbrirExclusao,
  refDeVolta,
}: PropriedadesAcoesCategoria) {
  const botaoSubir = useRef<HTMLButtonElement>(null);
  const botaoDescer = useRef<HTMLButtonElement>(null);
  const acaoAtiva = ativa ? 'Pausar' : 'Retomar';

  // Mover a linha no DOM tira o foco do botão no navegador: ele volta depois da mudança.
  useEffect(() => {
    if (movida) {
      (movida.deslocamento === -1 ? botaoSubir : botaoDescer).current?.focus();
    }
  }, [movida]);

  return (
    <>
      <div className="flex gap-2 md:order-last">
        <BotaoLinha
          ref={botaoSubir}
          travado={ocupado || posicao === 1}
          aria-label={`Subir ${nome}`}
          onClick={() => aoMover(-1)}
          className="w-11 px-0!"
        >
          <Seta sentido="cima" />
        </BotaoLinha>
        <BotaoLinha
          ref={botaoDescer}
          travado={ocupado || posicao === total}
          aria-label={`Descer ${nome}`}
          onClick={() => aoMover(1)}
          className="w-11 px-0!"
        >
          <Seta sentido="baixo" />
        </BotaoLinha>
      </div>
      <div className="col-span-2 grid grid-cols-3 gap-2 md:flex">
        <BotaoLinha
          ref={refDeVolta('renomear')}
          travado={ocupado}
          aria-label={`Renomear ${nome}`}
          onClick={aoAbrirRenomear}
        >
          Renomear
        </BotaoLinha>
        <BotaoLinha travado={ocupado} aria-label={`${acaoAtiva} ${nome}`} onClick={aoAlternarAtiva}>
          {acaoAtiva}
        </BotaoLinha>
        <BotaoLinha
          ref={refDeVolta('excluir')}
          travado={ocupado}
          aria-label={`Excluir ${nome}`}
          onClick={aoAbrirExclusao}
        >
          Excluir
        </BotaoLinha>
      </div>
    </>
  );
}

/**
 * Uma categoria na lista de gestão: posição, nome, a marca de pausada e as ações. Renomear
 * e excluir acontecem na própria linha; ao voltar, o foco volta ao botão que os abriu.
 */
export function LinhaCategoria({
  categoria,
  aoRenomear,
  aoAlternarAtiva,
  aoMover,
  aoExcluir,
  ...resto
}: PropriedadesLinhaCategoria) {
  const [modo, setModo] = useState<Modo>('vendo');
  const botaoDeVolta = useRef<BotaoDeVolta | null>(null);

  function voltar(botao: BotaoDeVolta) {
    botaoDeVolta.current = botao;
    setModo('vendo');
  }

  /** Ref do botão: recebe o foco se a linha acabou de voltar para ele. */
  function refDeVolta(botao: BotaoDeVolta) {
    return (elemento: HTMLButtonElement | null) => {
      if (elemento && botaoDeVolta.current === botao) {
        botaoDeVolta.current = null;
        elemento.focus();
      }
    };
  }

  async function confirmarExclusao() {
    if (!(await aoExcluir(categoria))) {
      voltar('excluir');
    }
  }

  return (
    <li
      aria-label={categoria.nome}
      className={juntarClasses(
        'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-3 md:flex md:gap-4 md:p-4',
        categoria.ativa ? 'border-borda bg-superficie' : 'border-dashed border-texto-suave/60 bg-fundo',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 has-[form]:col-span-2">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full border border-borda bg-fundo font-titulo text-base font-bold tabular-nums"
        >
          {resto.posicao}
        </span>
        {modo === 'renomeando' ? (
          <div className="min-w-0 flex-1">
            <FormularioNomeCategoria
              rotulo="Nome da categoria"
              rotuloBotao="Salvar nome"
              nomeAtual={categoria.nome}
              focarAoAbrir
              salvar={(token, entrada) => atualizarCategoria(token, categoria.id, entrada)}
              aoConcluir={(salva) => {
                aoRenomear(salva);
                voltar('renomear');
              }}
            >
              <BotaoLinha travado={false} className="min-h-12" onClick={() => voltar('renomear')}>
                Cancelar
              </BotaoLinha>
            </FormularioNomeCategoria>
          </div>
        ) : (
          <NomeCategoria nome={categoria.nome} ativa={categoria.ativa} />
        )}
      </div>

      {modo === 'confirmando' && (
        <ConfirmacaoExclusao
          ocupado={resto.ocupado}
          aoConfirmar={() => void confirmarExclusao()}
          aoCancelar={() => voltar('excluir')}
        />
      )}

      {modo === 'vendo' && (
        <AcoesCategoria
          categoria={categoria}
          {...resto}
          aoMover={(deslocamento) => aoMover(categoria, deslocamento)}
          aoAlternarAtiva={() => aoAlternarAtiva(categoria)}
          aoAbrirRenomear={() => setModo('renomeando')}
          aoAbrirExclusao={() => setModo('confirmando')}
          refDeVolta={refDeVolta}
        />
      )}
    </li>
  );
}
