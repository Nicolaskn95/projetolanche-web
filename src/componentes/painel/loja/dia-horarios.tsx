import { useId, useRef } from 'react';

import { type DiaSemana, type FaixaHorario, MAXIMO_FAIXAS_POR_DIA } from '@/contratos';
import type { ErrosFormulario } from '@/utilitarios/erros-formulario';
import { chaveFaixa, comPreposicao, NOMES_DIAS } from '@/utilitarios/horario';

import { FaixaHorarioCampos } from './faixa-horario-campos';

interface PropriedadesDia {
  readonly dia: DiaSemana;
  readonly faixas: readonly FaixaHorario[];
  readonly erros: ErrosFormulario['campos'];
  /** Chave da faixa recém-adicionada, que recebe o foco. */
  readonly faixaNova?: string;
  readonly aoMudar: (faixas: FaixaHorario[]) => void;
  readonly aoAdicionar: () => void;
}

/** Um dia da semana: as faixas, ou "Fechado" se não tem nenhuma, e o botão de adicionar. */
export function DiaHorarios({ dia, faixas, erros, faixaNova, aoMudar, aoAdicionar }: PropriedadesDia) {
  const grupo = useRef<HTMLFieldSetElement>(null);
  const idErro = useId();
  const erroDia = erros[`horarios.${dia}`];
  const cheio = faixas.length >= MAXIMO_FAIXAS_POR_DIA;
  const nome = NOMES_DIAS[dia];

  function remover(indice: number) {
    aoMudar(faixas.filter((_faixa, outro) => outro !== indice));
    // O fieldset está montado enquanto o botão de remover existe.
    grupo.current!.focus();
  }

  return (
    <fieldset
      ref={grupo}
      name={`horarios.${dia}`}
      tabIndex={-1}
      aria-describedby={erroDia ? idErro : undefined}
      className="flex flex-col gap-4 border-t border-borda py-5 first:border-t-0 first:pt-0 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-texto"
    >
      <legend className="sr-only">{nome}</legend>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <p aria-hidden="true" className="font-titulo text-lg font-bold">
            {nome}
          </p>
          {faixas.length === 0 && (
            <span className="rounded-full bg-fundo px-3 py-1 text-sm font-semibold text-texto-suave">
              Fechado
            </span>
          )}
        </div>
        <button
          type="button"
          disabled={cheio}
          onClick={aoAdicionar}
          className="-mr-3 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-texto transition-colors hover:bg-borda/40 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-current">
            <path d="M7 2h2v5h5v2H9v5H7V9H2V7h5V2Z" />
          </svg>
          Adicionar faixa{' '}
          <span className="sr-only">{comPreposicao(dia)}</span>
        </button>
      </div>
      {faixas.map((faixa, indice) => (
        <FaixaHorarioCampos
          key={indice}
          dia={dia}
          indice={indice}
          faixa={faixa}
          erros={erros}
          nova={faixaNova === chaveFaixa(dia, indice)}
          aoMudar={(alterada) => aoMudar(faixas.map((outra, i) => (i === indice ? alterada : outra)))}
          aoRemover={() => remover(indice)}
        />
      ))}
      {cheio && (
        <p className="text-sm text-texto-suave">Até {MAXIMO_FAIXAS_POR_DIA} faixas por dia.</p>
      )}
      {erroDia && (
        <p id={idErro} className="text-sm font-medium text-erro">
          {erroDia}
        </p>
      )}
    </fieldset>
  );
}
