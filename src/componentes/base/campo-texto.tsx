import { type InputHTMLAttributes, useId } from 'react';

import { juntarClasses } from '@/utilitarios/juntar-classes';

interface PropriedadesCampoTexto
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'name' | 'aria-invalid'> {
  /** Texto do rótulo, sempre visível. */
  readonly rotulo: string;
  /** Nome do campo no formulário; é também a chave dos erros. */
  readonly nome: string;
  /** Orientação curta mostrada abaixo do campo. */
  readonly dica?: string;
  /** Mensagem de erro; presente, o campo fica marcado como inválido. */
  readonly erro?: string;
}

/**
 * Campo de texto com rótulo, dica e erro ligados ao leitor de tela por `aria-describedby`.
 * Sem regra de negócio: quem decide o erro é o formulário.
 */
export function CampoTexto({ rotulo, nome, dica, erro, className, ...entrada }: PropriedadesCampoTexto) {
  const id = useId();
  const idDica = `${id}-dica`;
  const idErro = `${id}-erro`;
  const descricao = juntarClasses(dica && idDica, erro && idErro);

  return (
    <div className={juntarClasses('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {rotulo}
      </label>
      <input
        id={id}
        name={nome}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao || undefined}
        className="min-h-12 w-full rounded-xl border border-borda bg-superficie px-4 text-base text-texto shadow-xs transition-colors placeholder:text-texto-suave/70 hover:border-texto-suave focus-visible:border-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto/30 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-erro aria-invalid:focus-visible:outline-erro/30"
        {...entrada}
      />
      {dica && (
        <p id={idDica} className="text-sm text-texto-suave">
          {dica}
        </p>
      )}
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
