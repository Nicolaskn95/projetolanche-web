import { type FormEvent, type ReactNode, useId } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';

import { CabecalhoCartao, ESTILO_CARTAO } from './cartao-secao';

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
      className={ESTILO_CARTAO}
    >
      <CabecalhoCartao titulo={titulo} descricao={descricao} idTitulo={idTitulo} />
      <AvisoErro mensagem={erroGeral} />
      {children}
      <div className="flex flex-col gap-3 border-t border-borda pt-6 sm:flex-row sm:items-center">
        <Botao
          type="submit"
          disabled={travado}
          textoCarregando={enviando ? textoEnviando : undefined}
        >
          {rotuloBotao}
        </Botao>
        <p role="status" className="text-sm font-semibold text-texto-suave">
          {avisoConcluido}
        </p>
      </div>
    </form>
  );
}
