'use client';

import { useId } from 'react';

import type { LojaPainel } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import { definirLojaPausada } from '@/servicos/lojas.servico';
import { juntarClasses } from '@/utilitarios/juntar-classes';

interface PropriedadesCartaoPausa {
  readonly loja: LojaPainel;
  /** Recebe a loja que a rota devolveu, para a tela mostrar o estado novo. */
  readonly aoMudar: (loja: LojaPainel) => void;
}

const TEXTOS = {
  pausada: {
    titulo: 'Pedidos pausados',
    texto: 'O cardápio não aceita pedidos novos até você retomar. Os pedidos já recebidos continuam.',
    acao: 'Retomar pedidos',
    andamento: 'Retomando…',
    variante: 'primario',
  },
  liberada: {
    titulo: 'Pedidos liberados',
    texto: 'A loja recebe pedidos dentro do horário de funcionamento. Pause quando a cozinha não der conta.',
    acao: 'Pausar pedidos',
    andamento: 'Pausando…',
    variante: 'secundario',
  },
} as const;

const SEM_ENDERECO = ' Mas só depois que o endereço for preenchido.';

/**
 * Pausa manual do recebimento de pedidos (RF24), independente do horário. O estado mostrado
 * é sempre o da última resposta da rota, nunca o do clique.
 */
export function CartaoPausa({ loja, aoMudar }: PropriedadesCartaoPausa) {
  const idTitulo = useId();
  const { ocupado, aviso, executar } = useAcaoPorVez();
  const textos = loja.pausada ? TEXTOS.pausada : TEXTOS.liberada;
  const complemento = !loja.pausada && loja.endereco === null ? SEM_ENDERECO : '';

  function alternar() {
    void executar(
      (token) => definirLojaPausada(token, { pausada: !loja.pausada }),
      (nova) => {
        aoMudar(nova);
        return nova.pausada ? 'Pedidos pausados.' : 'Pedidos retomados.';
      },
    );
  }

  return (
    <section
      aria-labelledby={idTitulo}
      className={juntarClasses(
        'flex flex-col gap-4 rounded-2xl border p-5 shadow-xs md:p-8',
        loja.pausada ? 'border-alerta/50 bg-alerta-fundo' : 'border-borda bg-superficie',
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        <div className="flex flex-col gap-1.5">
          <h2
            id={idTitulo}
            className={juntarClasses(
              'flex items-center gap-3 font-titulo text-2xl font-bold tracking-tight md:text-3xl',
              loja.pausada && 'text-alerta',
            )}
          >
            <span
              aria-hidden="true"
              className={juntarClasses(
                'size-3.5 shrink-0 rounded-full',
                loja.pausada ? 'bg-alerta' : 'bg-texto',
              )}
            />
            {textos.titulo}
          </h2>
          <p className="max-w-prose text-base leading-relaxed text-texto-suave">
            {textos.texto}
            {complemento}
          </p>
        </div>
        <Botao
          variante={textos.variante}
          onClick={alternar}
          textoCarregando={ocupado ? textos.andamento : undefined}
          className="shrink-0 sm:min-w-52"
        >
          {textos.acao}
        </Botao>
      </div>
      <AvisoErro mensagem={aviso.erro} />
      <p role="status" className="sr-only">
        {aviso.anuncio}
      </p>
    </section>
  );
}
