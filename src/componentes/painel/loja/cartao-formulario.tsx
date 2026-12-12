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
  /** Presente, o botão fica travado e este texto, ao lado dele, diz por quê. */
  readonly motivoTravado?: string;
  /** Presente, aparece ao lado do botão como confirmação do último envio. */
  readonly avisoConcluido?: string;
  readonly rotuloBotao: string;
  readonly textoEnviando: string;
  readonly aoEnviar: (evento: FormEvent<HTMLFormElement>) => void;
  readonly children: ReactNode;
  /** Nível do título; `h3` quando o cartão está dentro de um grupo com `h2`. */
  readonly nivelTitulo?: 'h2' | 'h3';
  /** Id do cartão, alvo de links `#id`; o título (`${ancora}-titulo`) pode receber o foco. */
  readonly ancora?: string;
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
  motivoTravado,
  avisoConcluido,
  rotuloBotao,
  textoEnviando,
  aoEnviar,
  children,
  nivelTitulo: Titulo = 'h2',
  ancora,
}: PropriedadesCartaoFormulario) {
  const idGerado = useId();
  const idMotivo = `${idGerado}-motivo`;
  const idTitulo = ancora === undefined ? idGerado : `${ancora}-titulo`;
  return (
    <form
      id={ancora}
      noValidate
      aria-labelledby={idTitulo}
      onSubmit={aoEnviar}
      className="flex flex-col gap-6 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8"
    >
      <div className="flex flex-col gap-1.5">
        <Titulo
          id={idTitulo}
          tabIndex={ancora === undefined ? undefined : -1}
          className="font-titulo text-xl font-bold tracking-tight focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-texto md:text-2xl"
        >
          {titulo}
        </Titulo>
        <p className="max-w-prose text-base leading-relaxed text-texto-suave">{descricao}</p>
      </div>
      <AvisoErro mensagem={erroGeral} />
      {children}
      <div className="flex flex-col gap-3 border-t border-borda pt-6 sm:flex-row sm:items-center">
        <Botao
          type="submit"
          disabled={travado || motivoTravado !== undefined}
          aria-describedby={motivoTravado === undefined ? undefined : idMotivo}
          textoCarregando={enviando ? textoEnviando : undefined}
        >
          {rotuloBotao}
        </Botao>
        {motivoTravado !== undefined && (
          <p id={idMotivo} className="text-sm font-semibold text-texto-suave">
            {motivoTravado}
          </p>
        )}
        <p role="status" className="text-sm font-semibold text-texto-suave">
          {avisoConcluido}
        </p>
      </div>
    </form>
  );
}
