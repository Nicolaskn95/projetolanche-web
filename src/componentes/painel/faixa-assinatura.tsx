'use client';

import { LinkBotao } from '@/componentes/base/link-botao';
import { avisoDaAssinatura } from '@/utilitarios/aviso-assinatura';

import { useAssinaturaDoPainel } from './situacao-loja';

/** Faixa no topo de todas as telas do painel quando a loja está sem pagamento ou bloqueada (RF33, RF14). */
export function FaixaAssinatura() {
  const assinatura = useAssinaturaDoPainel();
  const aviso = assinatura && avisoDaAssinatura(assinatura);
  if (!aviso) {
    return null;
  }
  return (
    <div role="alert" className="border-b border-alerta/50 bg-alerta-fundo text-alerta">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4 md:px-8">
        <p className="leading-relaxed">{aviso.texto}</p>
        {aviso.comLink && (
          <LinkBotao
            href="/painel/assinatura"
            variante="secundario"
            className="min-h-11 shrink-0 self-start px-4 text-sm sm:self-auto"
          >
            Ir para Assinatura
          </LinkBotao>
        )}
      </div>
    </div>
  );
}
