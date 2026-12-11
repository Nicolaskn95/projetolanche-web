'use client';

import { useId } from 'react';

import { Botao } from '@/componentes/base/botao';
import { Folha, fecharFolha } from '@/componentes/base/folha';
import { type ProvedorPix, ROTULOS_PROVEDOR_PIX } from '@/contratos';

interface PropriedadesDialogoTrocarProvedorPix {
  readonly atual: ProvedorPix;
  readonly novo: ProvedorPix;
  /** O envio está em andamento: o botão fica travado (RNF10). */
  readonly ocupado: boolean;
  readonly aoConfirmar: () => void;
  readonly aoFechar: () => void;
}

/** Confirmação de trocar o provedor de PIX da plataforma (S5-8): diz o que muda para as lojas e para os pedidos. */
export function DialogoTrocarProvedorPix({ atual, novo, ocupado, aoConfirmar, aoFechar }: PropriedadesDialogoTrocarProvedorPix) {
  const idTitulo = useId();
  const nomeAtual = ROTULOS_PROVEDOR_PIX[atual];
  const nomeNovo = ROTULOS_PROVEDOR_PIX[novo];
  return (
    <Folha idTitulo={idTitulo} aoFechar={aoFechar}>
      <div className="flex flex-col gap-5 overflow-y-auto p-5 md:p-8">
        <div className="flex flex-col gap-2">
          <h2 id={idTitulo} className="font-titulo text-2xl font-extrabold tracking-tight">
            Trocar o provedor de PIX para o {nomeNovo}?
          </h2>
          <p className="leading-relaxed text-texto-suave">
            As lojas conectadas ao {nomeAtual} ficam sem PIX no checkout até conectar a conta no {nomeNovo}. Os pedidos
            PIX já feitos seguem pelo {nomeAtual}.
          </p>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Botao variante="secundario" onClick={fecharFolha}>
            Cancelar
          </Botao>
          <Botao onClick={aoConfirmar} textoCarregando={ocupado ? 'Trocando…' : undefined}>
            Trocar provedor
          </Botao>
        </div>
      </div>
    </Folha>
  );
}
