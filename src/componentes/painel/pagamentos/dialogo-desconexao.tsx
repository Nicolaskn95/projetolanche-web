'use client';

import { useId } from 'react';

import { Botao } from '@/componentes/base/botao';
import { Folha, fecharFolha } from '@/componentes/base/folha';
import { type ProvedorPix, ROTULOS_PROVEDOR_PIX } from '@/contratos';

interface PropriedadesDialogoDesconexao {
  readonly provedor: ProvedorPix;
  /** O envio da desconexão está em andamento: o botão fica travado (RNF10). */
  readonly ocupado: boolean;
  readonly aoConfirmar: () => void;
  readonly aoFechar: () => void;
}

/** Confirmação de desconectar o provedor PIX (RF29, E3-6 (b)): diz o que muda e o que o lojista passa a fazer. */
export function DialogoDesconexao({ provedor, ocupado, aoConfirmar, aoFechar }: PropriedadesDialogoDesconexao) {
  const idTitulo = useId();
  const nome = ROTULOS_PROVEDOR_PIX[provedor];
  return (
    <Folha idTitulo={idTitulo} aoFechar={aoFechar}>
      <div className="flex flex-col gap-5 overflow-y-auto p-5 md:p-8">
        <div className="flex flex-col gap-2">
          <h2 id={idTitulo} className="font-titulo text-2xl font-extrabold tracking-tight">
            Desconectar o {nome}
          </h2>
          <p className="leading-relaxed text-texto-suave">
            O PIX sai do checkout na hora. Pedidos PIX já pagos que forem recusados ou cancelados depois não serão
            estornados automaticamente: devolva o valor pela sua conta no {nome}.
          </p>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Botao variante="secundario" onClick={fecharFolha}>
            Voltar
          </Botao>
          <Botao variante="perigo" onClick={aoConfirmar} textoCarregando={ocupado ? 'Desconectando…' : undefined}>
            Desconectar
          </Botao>
        </div>
      </div>
    </Folha>
  );
}
