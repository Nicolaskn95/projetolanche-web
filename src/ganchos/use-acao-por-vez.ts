'use client';

import { useRef, useState } from 'react';

import type { CodigoErro } from '@/contratos';
import { temCodigo } from '@/servicos/api/erro-api';
import { useSessao } from '@/sessao/provedor-sessao';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';

/** O que a lista diz depois da última ação: um anúncio para o leitor de tela, ou um erro. */
export interface AvisoAcao {
  readonly anuncio?: string;
  readonly erro?: string;
}

/**
 * Ações de uma lista do cardápio que não passam por formulário, uma de cada vez (`ocupado`):
 * enquanto uma termina, as outras ficam travadas. `aoFalhar` decide o que mais fazer com o
 * erro, além de mostrar a mensagem da API.
 */
export function useAcaoPorVez(aoFalhar?: (erro: unknown) => void) {
  const { chamarAutenticado } = useSessao();
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<AvisoAcao>({});
  const emAndamento = useRef(false);

  /**
   * Chama a API; no sucesso, `aoConcluir` aplica a resposta e diz o anúncio.
   * `aoFalharLocal` pode assumir o erro (ex: dentro de um diálogo) retornando `true`, sem
   * duplicar o alerta fora dele nem acionar `aoFalhar`.
   */
  async function executar<R>(
    chamada: (tokenAcesso: string) => Promise<R>,
    aoConcluir: (resposta: R) => string,
    aoFalharLocal?: (erro: unknown) => boolean,
  ): Promise<boolean> {
    if (emAndamento.current) {
      return false;
    }
    emAndamento.current = true;
    setOcupado(true);
    setAviso({ anuncio: 'Salvando…' });
    try {
      setAviso({ anuncio: aoConcluir(await chamarAutenticado(chamada)) });
      return true;
    } catch (erro) {
      if (aoFalharLocal?.(erro)) {
        setAviso({});
      } else {
        informarFalha(erro);
      }
      return false;
    } finally {
      emAndamento.current = false;
      setOcupado(false);
    }
  }

  /** Para o erro de um formulário da lista (ex: editar) ser mostrado no mesmo lugar e tratado por `aoFalhar`. */
  function informarFalha(erro: unknown) {
    setAviso({ erro: mensagemDoErro(erro) });
    aoFalhar?.(erro);
  }

  /** Para o que a lista faz por formulário (criar, editar) ser anunciado no mesmo lugar. */
  function anunciar(anuncio: string) {
    setAviso({ anuncio });
  }

  return { ocupado, aviso, executar, anunciar, informarFalha };
}

/**
 * Para `aoFalhar` das listas que podem mudar em outro lugar: com o `codigo` que diz isso (ex:
 * `ORDEM_INVALIDA` no cardápio, `TRANSICAO_STATUS_INVALIDA` no Kanban), a lista é buscada de novo.
 */
export function recarregarNoCodigo(codigo: CodigoErro, recarregar: () => void) {
  return (erro: unknown) => {
    if (temCodigo(erro, codigo)) {
      recarregar();
    }
  };
}
