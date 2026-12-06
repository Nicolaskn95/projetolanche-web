'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { Botao } from '@/componentes/base/botao';
import { Folha, fecharFolha } from '@/componentes/base/folha';

import { type PropriedadesPreviaCardapio, TelefonePrevia } from './previa-cardapio';

/**
 * Botão flutuante da prévia no celular: abre o modal com a prévia atual (inclusive escolhas
 * ainda não salvas) e devolve o foco ao botão quando o modal fecha.
 */
export function PreviaFlutuante(props: PropriedadesPreviaCardapio) {
  const [aberta, setAberta] = useState(false);
  const idTitulo = useId();
  const botao = useRef<HTMLButtonElement>(null);
  const estavaAberta = useRef(false);

  useEffect(() => {
    if (estavaAberta.current && !aberta) {
      (botao.current as HTMLButtonElement).focus();
    }
    estavaAberta.current = aberta;
  }, [aberta]);

  return (
    <>
      <Botao
        ref={botao}
        aria-haspopup="dialog"
        aria-expanded={aberta}
        onClick={() => setAberta(true)}
        className="fixed right-4 bottom-4 z-30 shadow-lg"
      >
        Ver prévia
      </Botao>
      {aberta && (
        <Folha idTitulo={idTitulo} aoFechar={() => setAberta(false)}>
          <div className="flex flex-col gap-4 overflow-y-auto p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id={idTitulo} className="font-titulo text-xl font-bold tracking-tight">
                Prévia do cardápio
              </h2>
              <Botao variante="secundario" onClick={fecharFolha} className="min-h-11 px-4 text-sm">
                Fechar
              </Botao>
            </div>
            <TelefonePrevia {...props} />
          </div>
        </Folha>
      )}
    </>
  );
}
