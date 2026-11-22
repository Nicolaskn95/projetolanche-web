'use client';

import { useId, useRef, useState } from 'react';

import { type Relogio, useTempoRestante } from '@/acompanhamento/use-tempo-restante';
import { Botao } from '@/componentes/base/botao';

import { QrCodePix } from './qr-code-pix';

interface PropriedadesPagamentoPix {
  readonly copiaECola: string;
  readonly expiraEm: string;
  readonly agora: Relogio;
}

type AvisoCopia = 'copiado' | 'manual' | null;

const TEXTO_DO_AVISO = { copiado: 'Código copiado.', manual: 'Copie o código selecionado.' } as const;

/**
 * Pagar com PIX (RF06, seção 5.4): QR Code, Copia e Cola e o tempo que falta. O código fica
 * sempre visível; sem permissão da área de transferência, o botão o seleciona para copiar à mão.
 * Ao zerar a contagem só o aviso muda: o status é do servidor.
 */
export function PagamentoPix({ copiaECola, expiraEm, agora }: PropriedadesPagamentoPix) {
  const idCampo = useId();
  const campo = useRef<HTMLTextAreaElement>(null);
  const [aviso, setAviso] = useState<AvisoCopia>(null);
  const restante = useTempoRestante(expiraEm, agora);

  async function copiar(): Promise<void> {
    try {
      await navigator.clipboard.writeText(copiaECola);
      setAviso('copiado');
    } catch {
      const texto = campo.current as HTMLTextAreaElement;
      texto.focus();
      texto.select();
      setAviso('manual');
    }
  }

  return (
    <section aria-label="Pagar com PIX" className="flex flex-col items-center gap-5 rounded-2xl border border-borda bg-superficie p-5">
      <p className="text-center font-semibold" role="timer">
        {restante === null ? 'O prazo para pagar terminou.' : <>Pague em <span className="font-titulo text-xl tabular-nums">{restante}</span></>}
      </p>
      <QrCodePix codigo={copiaECola} />
      <div className="flex w-full flex-col gap-2">
        <label htmlFor={idCampo} className="font-semibold">
          Código PIX Copia e Cola
        </label>
        <textarea
          id={idCampo}
          ref={campo}
          readOnly
          rows={4}
          value={copiaECola}
          className="w-full resize-none rounded-xl border border-borda bg-fundo p-3 font-mono text-sm break-all focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto"
        />
        <Botao onClick={copiar}>Copiar</Botao>
        <p role="status" className="min-h-6 text-center text-texto-suave">
          {aviso === null ? '' : TEXTO_DO_AVISO[aviso]}
        </p>
      </div>
    </section>
  );
}
