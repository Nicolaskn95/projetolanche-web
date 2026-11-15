import { type FormEvent, type ReactNode, useId } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';

interface PropriedadesCartaoFormulario {
  readonly titulo: string;
  readonly descricao: string;
  /** Erro do formulário inteiro, mostrado no topo. */
  readonly erroGeral?: string;
  readonly enviando: boolean;
  /** Trava o botão de salvar enquanto outra ação do mesmo cartão está em andamento. */
  readonly travado?: boolean;
  /** Presente, aparece ao lado do botão como confirmação do último envio. */
  readonly avisoConcluido?: string;
  readonly rotuloBotao: string;
  readonly textoEnviando: string;
  readonly aoEnviar: (evento: FormEvent<HTMLFormElement>) => void;
  readonly children: ReactNode;
}

/**
 * Formulário de uma parte da loja num cartão: título que dá nome ao formulário, erro no topo,
 * campos, e o botão de salvar com a confirmação ao lado (anunciada pelo leitor de tela).
 */
export function CartaoFormulario({
  titulo,
  descricao,
  erroGeral,
  enviando,
  travado,
  avisoConcluido,
  rotuloBotao,
  textoEnviando,
  aoEnviar,
  children,
}: PropriedadesCartaoFormulario) {
  const idTitulo = useId();
  return (
    <form
      noValidate
      aria-labelledby={idTitulo}
      onSubmit={aoEnviar}
      className="flex flex-col gap-6 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id={idTitulo} className="font-titulo text-xl font-bold tracking-tight md:text-2xl">
          {titulo}
        </h2>
        <p className="max-w-prose text-base leading-relaxed text-texto-suave">{descricao}</p>
      </div>
      <AvisoErro mensagem={erroGeral} />
      {children}
      <div className="flex flex-col gap-3 border-t border-borda pt-6 sm:flex-row sm:items-center">
        <Botao type="submit" disabled={travado} textoCarregando={enviando ? textoEnviando : undefined}>
          {rotuloBotao}
        </Botao>
        <p role="status" className="text-sm font-semibold text-texto-suave">
          {avisoConcluido}
        </p>
      </div>
    </form>
  );
}
