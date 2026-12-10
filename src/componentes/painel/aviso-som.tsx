'use client';

import { Botao } from '@/componentes/base/botao';
import { useAlertaSonoro } from '@/tempo-real/provedor-som';

/**
 * O aviso do alerta sonoro (RF09, R4-11): no alto da área de conteúdo de qualquer tela do painel
 * do lojista, até a escolha entre "Ativar som" e "Agora não". Não rouba o foco, e a escolha
 * fica no aparelho, então também aparece com o painel somente leitura.
 */
export function AvisoSom() {
  const { escolhido, ativar, recusar } = useAlertaSonoro();
  if (escolhido) {
    return null;
  }
  return (
    <section
      aria-label="Alerta sonoro"
      className="mb-6 flex flex-col gap-3 rounded-2xl border border-alerta/40 bg-alerta-fundo p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="font-semibold text-alerta">Ative o som para ouvir um alerta a cada pedido novo.</p>
      <div className="flex shrink-0 flex-wrap gap-3">
        <Botao variante="secundario" onClick={ativar}>
          <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 fill-current">
            <path d="M9.4 3.2a.75.75 0 0 1 1.1.66v12.28a.75.75 0 0 1-1.1.66L5.3 14H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h2.3l4.1-2.8Z" />
            <path d="M13.5 6.3a.75.75 0 0 1 1.06.04 5.5 5.5 0 0 1 0 7.32.75.75 0 1 1-1.1-1.02 4 4 0 0 0 0-5.28.75.75 0 0 1 .04-1.06Z" />
          </svg>
          Ativar som
        </Botao>
        <Botao variante="secundario" onClick={recusar}>
          Agora não
        </Botao>
      </div>
    </section>
  );
}
