import { type ReactNode, useId } from 'react';

import { juntarClasses } from '@/utilitarios/juntar-classes';

/** Atributos que ligam o controle (campo, caixa de texto, seleção) ao rótulo, à dica e ao erro. */
export interface LigacaoCampo {
  readonly id: string;
  readonly name: string;
  readonly 'aria-invalid': true | undefined;
  readonly 'aria-describedby': string | undefined;
}

export interface PropriedadesMolduraCampo {
  /** Texto do rótulo, sempre visível. */
  readonly rotulo: string;
  /** Nome do campo no formulário; é também a chave dos erros. */
  readonly nome: string;
  /** Orientação curta mostrada abaixo do campo. */
  readonly dica?: string;
  /** Quanto do limite já foi usado (ex: "120 de 500 caracteres"), abaixo do campo, à direita. */
  readonly contador?: string;
  /** Mensagem de erro; presente, o campo fica marcado como inválido. */
  readonly erro?: string;
  readonly className?: string;
  /** O rótulo fica só para o leitor de tela (a tela já diz o que o campo é). */
  readonly rotuloOculto?: boolean;
}

/** Aparência comum dos controles: borda, foco visível, travado e inválido. */
export const ESTILO_CONTROLE =
  'w-full rounded-xl border border-borda bg-superficie px-4 text-base text-texto shadow-xs transition-colors placeholder:text-texto-suave/70 hover:border-texto-suave focus-visible:border-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto/30 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-erro aria-invalid:focus-visible:outline-erro/30';

/**
 * Rótulo, dica e erro em volta de um controle, ligados ao leitor de tela por
 * `aria-describedby`. Sem regra de negócio: quem decide o erro é o formulário.
 */
export function MolduraCampo({
  rotulo,
  nome,
  dica,
  contador,
  erro,
  className,
  rotuloOculto,
  children,
}: PropriedadesMolduraCampo & { readonly children: (ligacao: LigacaoCampo) => ReactNode }) {
  const id = useId();
  const idDica = `${id}-dica`;
  const idContador = `${id}-contador`;
  const idErro = `${id}-erro`;
  const descricao = juntarClasses(dica && idDica, contador && idContador, erro && idErro);

  return (
    <div className={juntarClasses('flex flex-col gap-2', className)}>
      <label htmlFor={id} className={rotuloOculto ? 'sr-only' : 'text-sm font-semibold'}>
        {rotulo}
      </label>
      {children({
        id,
        name: nome,
        'aria-invalid': erro ? true : undefined,
        'aria-describedby': descricao || undefined,
      })}
      <Orientacao dica={dica} idDica={idDica} contador={contador} idContador={idContador} />
      {erro && (
        <p id={idErro} className="flex items-start gap-1.5 text-sm font-medium text-erro">
          <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 fill-current">
            <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm-.75 3.5h1.5v4.5h-1.5V4.5Zm0 6h1.5V12h-1.5v-1.5Z" />
          </svg>
          {erro}
        </p>
      )}
    </div>
  );
}

interface PropriedadesOrientacao extends Pick<PropriedadesMolduraCampo, 'dica' | 'contador'> {
  readonly idDica: string;
  readonly idContador: string;
}

/** A linha abaixo do campo: a dica à esquerda e o contador à direita. */
function Orientacao({ dica, idDica, contador, idContador }: PropriedadesOrientacao) {
  if (!dica && !contador) {
    return null;
  }
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-texto-suave">
      {dica && <p id={idDica}>{dica}</p>}
      {contador && (
        <p id={idContador} className="ml-auto tabular-nums">
          {contador}
        </p>
      )}
    </div>
  );
}
