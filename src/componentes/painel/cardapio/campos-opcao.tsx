'use client';

import { useEffect, useRef } from 'react';

import { CampoTexto } from '@/componentes/base/campo-texto';
import type { ErrosFormulario } from '@/utilitarios/erros-formulario';
import { limparTextoReais } from '@/utilitarios/dinheiro';
import type { MudancaOpcao, OpcaoRascunho } from '@/utilitarios/rascunho-grupo-opcoes';

import { BotaoLinha } from './botao-linha';
import { Seta } from './seta';

interface PropriedadesCamposOpcao {
  readonly opcao: OpcaoRascunho;
  /** Posição na lista, começando em 1, e o total de opções. */
  readonly posicao: number;
  readonly total: number;
  readonly erros: ErrosFormulario['campos'];
  /** A opção acabou de ser adicionada: o foco vai para o nome. */
  readonly nova: boolean;
  /** Presente quando esta opção acabou de ser movida, para o foco voltar ao botão usado. */
  readonly movida?: { readonly deslocamento: -1 | 1 };
  readonly aoMudar: (mudanca: MudancaOpcao) => void;
  readonly aoMover: (deslocamento: -1 | 1) => void;
  readonly aoRemover: () => void;
}

/** Uma opção do grupo no formulário: nome, preço adicional em reais, esgotada, posição e remover. */
export function CamposOpcao({
  opcao,
  posicao,
  total,
  erros,
  nova,
  movida,
  aoMudar,
  aoMover,
  aoRemover,
}: PropriedadesCamposOpcao) {
  const botaoSubir = useRef<HTMLButtonElement>(null);
  const botaoDescer = useRef<HTMLButtonElement>(null);
  const caminho = `opcoes.${posicao - 1}`;
  const nome = opcao.nome || `opção ${posicao}`;

  // Mover a opção no DOM tira o foco do botão no navegador: ele volta depois da mudança.
  useEffect(() => {
    if (movida) {
      (movida.deslocamento === -1 ? botaoSubir : botaoDescer).current?.focus();
    }
  }, [movida]);

  return (
    <fieldset className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-xl border border-borda bg-fundo p-3 md:grid-cols-[minmax(0,1fr)_9rem_auto_auto] md:p-4">
      <legend className="sr-only">Opção {posicao}</legend>
      <CampoTexto
        rotulo="Nome da opção"
        nome={`${caminho}.nome`}
        required
        maxLength={80}
        autoComplete="off"
        autoFocus={nova}
        value={opcao.nome}
        onChange={(evento) => aoMudar({ nome: evento.target.value })}
        erro={erros[`${caminho}.nome`]}
        className="col-span-2 md:col-span-1"
      />
      <CampoTexto
        rotulo="Preço adicional (R$)"
        nome={`${caminho}.precoAdicional`}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        value={opcao.preco}
        onChange={(evento) => aoMudar({ preco: limparTextoReais(evento.target.value) })}
        erro={erros[`${caminho}.precoAdicional`]}
      />
      <label className="flex min-h-12 cursor-pointer items-center gap-2 self-end text-sm font-semibold md:mt-7 md:self-start">
        <input
          type="checkbox"
          checked={opcao.esgotada}
          onChange={(evento) => aoMudar({ esgotada: evento.target.checked })}
          className="size-5 cursor-pointer accent-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto"
        />
        Esgotada
      </label>
      <div className="col-span-2 flex justify-end gap-2 md:col-span-1 md:mt-7">
        <BotaoLinha
          ref={botaoSubir}
          travado={posicao === 1}
          aria-label={`Subir ${nome}`}
          onClick={() => aoMover(-1)}
          className="w-11 px-0!"
        >
          <Seta sentido="cima" />
        </BotaoLinha>
        <BotaoLinha
          ref={botaoDescer}
          travado={posicao === total}
          aria-label={`Descer ${nome}`}
          onClick={() => aoMover(1)}
          className="w-11 px-0!"
        >
          <Seta sentido="baixo" />
        </BotaoLinha>
        <BotaoLinha
          travado={false}
          aria-label={`Remover ${nome}`}
          onClick={aoRemover}
          className="w-11 px-0! hover:border-erro/60 hover:text-erro"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-current">
            <path d="M3.7 2.3 8 6.6l4.3-4.3 1.4 1.4L9.4 8l4.3 4.3-1.4 1.4L8 9.4l-4.3 4.3-1.4-1.4L6.6 8 2.3 3.7l1.4-1.4Z" />
          </svg>
        </BotaoLinha>
      </div>
    </fieldset>
  );
}
