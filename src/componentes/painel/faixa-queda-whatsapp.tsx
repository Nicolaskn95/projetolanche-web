'use client';

import { useId } from 'react';

import { LinkBotao } from '@/componentes/base/link-botao';
import { useCanalPainelCompartilhado } from '@/tempo-real/provedor-tempo-real-painel';
import { dataEHoraNaLoja } from '@/utilitarios/data-hora-loja';

/**
 * Faixa exibida no topo de todas as telas internas do painel enquanto a conexão do
 * WhatsApp estiver caída (`caiuEm` preenchido, RF30, decisão E4-1 (a)).
 */
export function FaixaQuedaWhatsapp() {
  const idTitulo = useId();
  const compartilhado = useCanalPainelCompartilhado();
  const estado = compartilhado?.whatsapp.estado;

  if (estado?.situacao !== 'pronto' || estado.valor.caiuEm === null) {
    return null;
  }

  return (
    <div
      role="alert"
      aria-labelledby={idTitulo}
      className="border-b border-alerta/50 bg-alerta-fundo text-alerta"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4 md:px-8">
        <p className="leading-relaxed">
          <strong id={idTitulo} className="font-semibold">
            WhatsApp desconectado desde {dataEHoraNaLoja(estado.valor.caiuEm)}
          </strong>
          {'. '}
          Os clientes não estão recebendo mensagens, mas os pedidos continuam normais.
        </p>
        <LinkBotao
          href="/painel/whatsapp"
          variante="secundario"
          className="min-h-11 shrink-0 self-start px-4 text-sm sm:self-auto"
        >
          Conectar WhatsApp
        </LinkBotao>
      </div>
    </div>
  );
}
