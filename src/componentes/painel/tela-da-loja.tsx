'use client';

import type { ReactNode } from 'react';

import type { LojaPainel } from '@/contratos';
import { Botao } from '@/componentes/base/botao';
import { Girador } from '@/componentes/base/girador';
import { QuadroAviso } from '@/componentes/base/quadro-aviso';
import { useLojaDaSessao } from '@/ganchos/use-loja-da-sessao';

interface PropriedadesTelaDaLoja {
  readonly titulo: string;
  readonly descricao: string;
  /** Texto enquanto a loja carrega e título do aviso quando ela não abre. */
  readonly textoCarregando: string;
  readonly tituloFalha: string;
  /** O conteúdo com a loja carregada; `trocarLoja` guarda a loja devolvida ao salvar. */
  readonly children: (loja: LojaPainel, trocarLoja: (loja: LojaPainel) => void) => ReactNode;
}

/**
 * Tela do painel sobre a loja da sessão: título, e o conteúdo depois que a loja carrega,
 * com o aviso de carregando e o de falha com "Tentar de novo".
 */
export function TelaDaLoja({
  titulo,
  descricao,
  textoCarregando,
  tituloFalha,
  children,
}: PropriedadesTelaDaLoja) {
  const { estado, tentarDeNovo, trocarLoja } = useLojaDaSessao();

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
    return children(estado.loja, trocarLoja);
  }

  return (
    <section className="flex flex-col gap-8">
      <div className="flex max-w-2xl flex-col gap-2">
        <h1 className="font-titulo text-3xl leading-tight font-bold tracking-tight md:text-4xl">
          {titulo}
        </h1>
        <p className="text-lg leading-relaxed text-texto-suave">{descricao}</p>
      </div>
      {conteudo()}
    </section>
  );
}
