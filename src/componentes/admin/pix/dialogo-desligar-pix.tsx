'use client';

import { useId } from 'react';

import { Botao } from '@/componentes/base/botao';
import { Folha, fecharFolha } from '@/componentes/base/folha';

interface PropriedadesDialogoDesligarPix {
  /** O envio está em andamento: o botão fica travado (RNF10). */
  readonly ocupado: boolean;
  readonly aoConfirmar: () => void;
  readonly aoFechar: () => void;
}

/** Confirmação de desligar o PIX da plataforma (E6-11 (a)): diz o que muda para as lojas e para os pedidos. */
export function DialogoDesligarPix({ ocupado, aoConfirmar, aoFechar }: PropriedadesDialogoDesligarPix) {
  const idTitulo = useId();
  return (
    <Folha idTitulo={idTitulo} aoFechar={aoFechar}>
      <div className="flex flex-col gap-5 overflow-y-auto p-5 md:p-8">
        <div className="flex flex-col gap-2">
          <h2 id={idTitulo} className="font-titulo text-2xl font-extrabold tracking-tight">
            Desligar o PIX?
          </h2>
          <p className="leading-relaxed text-texto-suave">
            Ele sai do checkout de todas as lojas na hora. As conexões das lojas ficam guardadas, e os pedidos PIX já
            feitos seguem até pagar ou expirar.
          </p>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Botao variante="secundario" onClick={fecharFolha}>
            Voltar
          </Botao>
          <Botao variante="perigo" onClick={aoConfirmar} textoCarregando={ocupado ? 'Desligando…' : undefined}>
            Desligar o PIX
          </Botao>
        </div>
      </div>
    </Folha>
  );
}
