'use client';

import { useState } from 'react';

import { Botao } from '@/componentes/base/botao';

interface PropriedadesCancelar {
  readonly numero: number;
  readonly enviando: boolean;
  readonly aoConfirmar: () => void;
}

/**
 * "Cancelar pedido" (RF19), só renderizado com `podeCancelar`. Cancelar não se desfaz: o toque
 * abre uma confirmação antes de enviar, para um toque sem querer não cancelar o pedido.
 */
export function CancelarPedido({ numero, enviando, aoConfirmar }: PropriedadesCancelar) {
  const [confirmando, setConfirmando] = useState(false);
  if (!confirmando) {
    return (
      <Botao variante="secundario" onClick={() => setConfirmando(true)} className="self-start text-erro">
        Cancelar pedido
      </Botao>
    );
  }
  return (
    <section aria-label="Confirmar o cancelamento" className="flex flex-col gap-4 rounded-2xl border border-erro/40 bg-erro-fundo p-5">
      <p className="font-semibold text-erro">Cancelar o pedido #{numero}? A loja é avisada e o pedido não é feito.</p>
      <div className="flex flex-wrap gap-3">
        <Botao variante="perigo" onClick={aoConfirmar} textoCarregando={enviando ? 'Cancelando…' : undefined}>
          Sim, cancelar
        </Botao>
        <Botao variante="secundario" disabled={enviando} onClick={() => setConfirmando(false)}>
          Manter pedido
        </Botao>
      </div>
    </section>
  );
}
