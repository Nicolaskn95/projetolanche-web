'use client';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { recarregarNoCodigo, useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';

interface PropriedadesCarregarMais<T, P> {
  /** Cursor da próxima página; `null` quando não há mais e o botão some. */
  readonly proximoCursor: string | null;
  readonly acoes: AcoesRecurso<T>;
  /** Função de serviço que busca a página que começa no cursor. */
  readonly buscarPagina: (tokenAcesso: string, cursor: string) => Promise<P>;
  /** Acrescenta a página nova ao que já está na tela e guarda o cursor novo. */
  readonly juntar: (atual: T, pagina: P) => T;
}

/**
 * "Carregar mais" das listas paginadas do painel (RF13). Cursor que o servidor recusa (`VALIDACAO`)
 * relê a primeira página; o erro da API fica visível acima do botão.
 */
export function CarregarMais<T, P>({ proximoCursor, acoes, buscarPagina, juntar }: PropriedadesCarregarMais<T, P>) {
  const { ocupado, aviso, executar } = useAcaoPorVez(recarregarNoCodigo('VALIDACAO', acoes.recarregar));

  function carregar(cursor: string) {
    void executar(
      (token) => buscarPagina(token, cursor),
      (pagina) => {
        acoes.atualizar((atual) => juntar(atual, pagina));
        return 'Mais itens carregados.';
      },
    );
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <AvisoErro mensagem={aviso.erro} />
      <p role="status" className="text-sm font-semibold text-texto-suave empty:hidden">
        {ocupado ? 'Carregando…' : aviso.anuncio}
      </p>
      {proximoCursor !== null && (
        <Botao
          variante="secundario"
          aria-disabled={ocupado || undefined}
          onClick={ocupado ? undefined : () => carregar(proximoCursor)}
          className="aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
        >
          Carregar mais
        </Botao>
      )}
    </div>
  );
}
