'use client';

import type { ReactNode } from 'react';

import { Botao } from '@/componentes/base/botao';
import { Girador } from '@/componentes/base/girador';
import { QuadroAviso } from '@/componentes/base/quadro-aviso';
import { type AcoesRecurso, useRecursoDaSessao } from '@/ganchos/use-recurso-da-sessao';

interface PropriedadesTelaDoPainel<T> {
  readonly titulo: string;
  readonly descricao: string;
  /** Descrição que depende do recurso: vale depois de carregar; até lá fica `descricao`. */
  readonly descricaoCarregada?: (valor: T) => string;
  /** Função de serviço que busca o que a tela mostra (a loja, o cardápio). */
  readonly buscar: (tokenAcesso: string) => Promise<T>;
  /** Texto enquanto o recurso carrega e título do aviso quando ele não abre. */
  readonly textoCarregando: string;
  readonly tituloFalha: string;
  /** O conteúdo com o recurso carregado. */
  readonly children: (valor: T, acoes: AcoesRecurso<T>) => ReactNode;
}

/**
 * Tela do painel sobre um recurso da sessão: título, e o conteúdo depois que o recurso
 * carrega, com o aviso de carregando e o de falha com "Tentar de novo".
 */
export function TelaDoPainel<T>({
  titulo,
  descricao,
  descricaoCarregada,
  buscar,
  textoCarregando,
  tituloFalha,
  children,
}: PropriedadesTelaDoPainel<T>) {
  const { estado, tentarDeNovo, acoes } = useRecursoDaSessao(buscar);

  function conteudo() {
    if (estado.situacao === 'carregando') {
      return (
        <p role="status" className="flex items-center gap-3 text-texto-suave">
          <Girador className="size-5" />
          {textoCarregando}
        </p>
      );
    }
    if (estado.situacao === 'falhou') {
      return (
        <QuadroAviso titulo={tituloFalha} texto={estado.mensagem}>
          <Botao variante="secundario" onClick={tentarDeNovo} className="self-start">
            Tentar de novo
          </Botao>
        </QuadroAviso>
      );
    }
    return children(estado.valor, acoes);
  }

  return (
    <section className="flex flex-col gap-8">
      <div className="flex max-w-2xl flex-col gap-2">
        <h1 className="font-titulo text-3xl leading-tight font-bold tracking-tight md:text-4xl">
          {titulo}
        </h1>
        <p className="text-lg leading-relaxed text-texto-suave">{estado.situacao === 'pronto' && descricaoCarregada ? descricaoCarregada(estado.valor) : descricao}</p>
      </div>
      {conteudo()}
    </section>
  );
}
