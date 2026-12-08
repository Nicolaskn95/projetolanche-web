import { useId } from 'react';

import type { DiaSemana, FaixaHorario } from '@/contratos';
import { CampoTexto } from '@/componentes/base/campo-texto';
import type { ErrosFormulario } from '@/utilitarios/erros-formulario';
import { atravessaMeiaNoite, chaveFaixa, diaSeguinte, NOMES_DIAS } from '@/utilitarios/horario';

interface PropriedadesFaixa {
  readonly dia: DiaSemana;
  readonly indice: number;
  readonly faixa: FaixaHorario;
  readonly erros: ErrosFormulario['campos'];
  /** A faixa acabou de ser adicionada: o foco vai para a abertura. */
  readonly nova: boolean;
  readonly aoMudar: (faixa: FaixaHorario) => void;
  readonly aoRemover: () => void;
}

/** Uma faixa de um dia: abre, fecha e remover. Avisa quando fecha no dia seguinte. */
export function FaixaHorarioCampos({
  dia,
  indice,
  faixa,
  erros,
  nova,
  aoMudar,
  aoRemover,
}: PropriedadesFaixa) {
  const idErro = useId();
  const chave = chaveFaixa(dia, indice);
  const erroFaixa = erros[chave];
  const nomeDia = NOMES_DIAS[dia];

  return (
    <fieldset
      name={chave}
      tabIndex={-1}
      aria-describedby={erroFaixa ? idErro : undefined}
      className="flex flex-col gap-2 rounded-xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-texto"
    >
      <legend className="sr-only">
        {nomeDia}, faixa {indice + 1}
      </legend>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-2">
        <CampoTexto
          rotulo="Abre"
          rotuloOculto
          className="[&_input]:px-2.5"
          nome={`${chave}.abertura`}
          type="time"
          required
          autoFocus={nova}
          value={faixa.abertura}
          onChange={(evento) => aoMudar({ ...faixa, abertura: evento.target.value })}
          erro={erros[`${chave}.abertura`]}
        />
        <CampoTexto
          rotulo="Fecha"
          rotuloOculto
          className="[&_input]:px-2.5"
          nome={`${chave}.fechamento`}
          type="time"
          required
          value={faixa.fechamento}
          onChange={(evento) => aoMudar({ ...faixa, fechamento: evento.target.value })}
          dica={
            atravessaMeiaNoite(faixa)
              ? `Fecha no dia seguinte (${NOMES_DIAS[diaSeguinte(dia)].toLowerCase()}).`
              : undefined
          }
          erro={erros[`${chave}.fechamento`]}
        />
        <button
          type="button"
          onClick={aoRemover}
          aria-label={`Remover faixa ${indice + 1} de ${nomeDia.toLowerCase()}`}
          className="inline-flex size-12 items-center justify-center rounded-full text-texto-suave transition-colors hover:bg-erro-fundo hover:text-erro focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-current">
            <path d="M3.7 2.3 8 6.6l4.3-4.3 1.4 1.4L9.4 8l4.3 4.3-1.4 1.4L8 9.4l-4.3 4.3-1.4-1.4L6.6 8 2.3 3.7l1.4-1.4Z" />
          </svg>
        </button>
      </div>
      {erroFaixa && (
        <p id={idErro} className="text-sm font-medium text-erro">
          {erroFaixa}
        </p>
      )}
    </fieldset>
  );
}
