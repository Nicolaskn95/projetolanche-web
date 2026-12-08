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
      className="@container border-t border-borda py-3 first:border-t-0 first:pt-0 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-texto"
    >
      <legend className="sr-only">{nome}</legend>
      <div className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-2 @sm:grid-cols-[4.25rem_minmax(0,1fr)_auto] @sm:items-start">
        <p aria-hidden="true" className="font-titulo text-sm font-bold @sm:flex @sm:min-h-12 @sm:items-center">
          {nome}
        </p>
        <div className="col-span-2 row-start-2 flex min-w-0 flex-col gap-2 @sm:col-span-1 @sm:col-start-2 @sm:row-start-1">
          {faixas.length === 0 && (
            <span className="w-fit rounded-full bg-fundo px-3 py-1 text-sm font-semibold text-texto-suave @sm:my-2.5">
              Fechado
            </span>
          )}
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
        </div>
        <button
          type="button"
          disabled={cheio}
          onClick={aoAdicionar}
          aria-label={`Adicionar faixa ${comPreposicao(dia)}`}
          className="col-start-2 row-start-1 inline-flex size-11 shrink-0 items-center justify-center justify-self-end rounded-full text-texto transition-colors hover:bg-borda/40 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent @sm:col-start-3 @sm:mt-0.5"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-current">
            <path d="M7 2h2v5h5v2H9v5H7V9H2V7h5V2Z" />
          </svg>
        </button>
        {cheio && (
          <p className="col-span-2 text-sm text-texto-suave @sm:col-span-1 @sm:col-start-2">
            Até {MAXIMO_FAIXAS_POR_DIA} faixas por dia.
          </p>
        )}
        {erroDia && (
          <p id={idErro} className="col-span-2 text-sm font-medium text-erro @sm:col-span-1 @sm:col-start-2">
            {erroDia}
          </p>
        )}
      </div>
    </fieldset>
  );
}
