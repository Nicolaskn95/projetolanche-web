'use client';

import { useState } from 'react';

import type { CardapioPainel, Categoria } from '@/contratos';
import { ErroApi } from '@/servicos/api/erro-api';
import { definirCategoriaAtiva, excluirCategoria, ordenarCategorias } from '@/servicos/cardapio.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import {
  comCategoriaSalva,
  comCategoriasNaOrdem,
  idsComCategoriaMovida,
  semCategoria,
} from '@/utilitarios/categorias-do-cardapio';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';

import type { AcoesRecurso } from './use-recurso-da-sessao';

/** O que a lista diz depois da última ação: um anúncio para o leitor de tela, ou um erro. */
export interface AvisoCategorias {
  readonly anuncio?: string;
  readonly erro?: string;
}

/** A última categoria movida, para a linha dela pôr o foco de volta no botão usado. */
export interface CategoriaMovida {
  readonly categoriaId: string;
  readonly deslocamento: -1 | 1;
}

/**
 * Ações da lista de categorias que não passam por formulário: pausar ou retomar, excluir e
 * mover. Uma de cada vez (`ocupado`), porque a reordenação manda a lista inteira e não pode
 * correr junto com outra mudança. `ORDEM_INVALIDA` quer dizer que a lista mudou em outro
 * lugar: o cardápio é recarregado.
 */
export function useAcoesCategorias(
  categorias: readonly Categoria[],
  { atualizar, recarregar }: AcoesRecurso<CardapioPainel>,
) {
  const { chamarAutenticado } = useSessao();
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<AvisoCategorias>({});
  const [movida, setMovida] = useState<CategoriaMovida | null>(null);

  /** Chama a API; no sucesso, `aoConcluir` aplica a resposta e diz o anúncio. */
  async function executar<R>(
    chamada: (tokenAcesso: string) => Promise<R>,
    aoConcluir: (resposta: R) => string,
  ): Promise<boolean> {
    setOcupado(true);
    setAviso({ anuncio: 'Salvando…' });
    try {
      setAviso({ anuncio: aoConcluir(await chamarAutenticado(chamada)) });
      return true;
    } catch (erro) {
      setAviso({ erro: mensagemDoErro(erro) });
      if (erro instanceof ErroApi && erro.codigo === 'ORDEM_INVALIDA') {
        recarregar();
      }
      return false;
    } finally {
      setOcupado(false);
    }
  }

  function alternarAtiva({ id, nome, ativa }: Categoria) {
    return executar(
      (token) => definirCategoriaAtiva(token, id, { ativa: !ativa }),
      (salva) => {
        atualizar((cardapio) => comCategoriaSalva(cardapio, salva));
        return salva.ativa
          ? `${nome} voltou ao cardápio do cliente.`
          : `${nome} foi pausada e saiu do cardápio do cliente.`;
      },
    );
  }

  function excluir({ id, nome }: Categoria) {
    return executar(
      (token) => excluirCategoria(token, id),
      () => {
        atualizar((cardapio) => semCategoria(cardapio, id));
        return `${nome} foi excluída.`;
      },
    );
  }

  function mover({ id, nome }: Categoria, deslocamento: -1 | 1) {
    const ids = idsComCategoriaMovida(categorias, id, deslocamento);
    return executar(
      (token) => ordenarCategorias(token, { ids }),
      () => {
        atualizar((cardapio) => comCategoriasNaOrdem(cardapio, ids));
        setMovida({ categoriaId: id, deslocamento });
        return `${nome} agora é a ${ids.indexOf(id) + 1}ª de ${ids.length}.`;
      },
    );
  }

  /** Para o que a lista faz por formulário (criar, renomear) ser anunciado no mesmo lugar. */
  function anunciar(anuncio: string) {
    setAviso({ anuncio });
  }

  return { ocupado, aviso, movida, alternarAtiva, excluir, mover, anunciar };
}
