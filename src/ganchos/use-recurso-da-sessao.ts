'use client';

import { useEffect, useState } from 'react';

import { useSessao } from '@/sessao/provedor-sessao';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';

export type EstadoRecurso<T> =
  | { readonly situacao: 'carregando' }
  | { readonly situacao: 'falhou'; readonly mensagem: string }
  | { readonly situacao: 'pronto'; readonly valor: T };

/** O que a tela pode fazer com o recurso já carregado. */
export interface AcoesRecurso<T> {
  /**
   * Aplica uma mudança sobre o valor atual (ex: a resposta de um salvamento). Recebe uma
   * função, e não o valor, para duas respostas seguidas não apagarem uma a outra.
   */
  readonly atualizar: (transformar: (atual: T) => T) => void;
  /** Busca o recurso de novo sem tirar da tela o que já está nela (ex: depois de um conflito). */
  readonly recarregar: () => void;
}

const CARREGANDO = { situacao: 'carregando' } as const;

/**
 * Busca um recurso da sessão (a loja, o cardápio) ao abrir a tela. `buscar` é uma função de
 * serviço, fixa entre renderizações. `tentarDeNovo` busca outra vez depois de uma falha.
 */
export function useRecursoDaSessao<T>(buscar: (tokenAcesso: string) => Promise<T>) {
  const { chamarAutenticado } = useSessao();
  const [estado, setEstado] = useState<EstadoRecurso<T>>(CARREGANDO);
  // Um objeto novo a cada tentativa faz o efeito buscar de novo.
  const [tentativa, setTentativa] = useState({});

  // Resposta que chega depois de sair da tela não muda nada, porque o componente já não existe.
  useEffect(() => {
    chamarAutenticado(buscar).then(
      (valor) => setEstado({ situacao: 'pronto', valor }),
      (erro: unknown) => setEstado({ situacao: 'falhou', mensagem: mensagemDoErro(erro) }),
    );
  }, [chamarAutenticado, buscar, tentativa]);

  function tentarDeNovo() {
    setEstado(CARREGANDO);
    setTentativa({});
  }

  const acoes: AcoesRecurso<T> = {
    atualizar: (transformar) =>
      setEstado((atual) =>
        atual.situacao === 'pronto' ? { situacao: 'pronto', valor: transformar(atual.valor) } : atual,
      ),
    recarregar: () => setTentativa({}),
  };

  return {
    estado,
    tentarDeNovo,
    acoes,
    /** Define o recurso como pronto com o valor recebido (ex.: atualização por evento). */
    definir: (valor: T) => setEstado({ situacao: 'pronto', valor }),
  };
}
