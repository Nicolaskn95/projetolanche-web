'use client';

import { useState } from 'react';

import type { useCupom } from '@/checkout/use-cupom';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { Girador } from '@/componentes/base/girador';
import { ESTILO_ACAO_SECUNDARIA_LOJA, FOCO_LOJA } from '@/componentes/cardapio/estilos-loja';

/**
 * O campo "Cupom de desconto" do resumo (RF18): digita, "Aplicar" valida pelo servidor e o
 * motivo da recusa fica no próprio campo. Com cupom aplicado, mostra qual é e "Remover"; o campo
 * segue livre para trocar por outro (um cupom por pedido, seção 5.5). O desconto em si aparece
 * nas linhas do resumo.
 */
export function CampoCupom({ cupom }: { readonly cupom: ReturnType<typeof useCupom> }) {
  const [texto, setTexto] = useState('');
  const { aplicado, erro, validando, conferindo } = cupom;
  return (
    <div className="flex flex-col gap-3">
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={(evento) => {
          evento.preventDefault();
          void cupom.aplicar(texto).then((aplicou) => aplicou && setTexto(''));
        }}
      >
        <CampoTexto
          rotulo="Cupom de desconto"
          nome="cupom"
          autoCapitalize="characters"
          autoComplete="off"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          erro={erro}
        />
        <button type="submit" disabled={validando} className={`${ESTILO_ACAO_SECUNDARIA_LOJA} self-start disabled:cursor-not-allowed disabled:opacity-60`}>
          {validando ? (
            <>
              <Girador />
              Validando…
            </>
          ) : (
            'Aplicar'
          )}
        </button>
      </form>
      {aplicado !== null && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-borda px-4 py-2">
          <p role="status" className="flex min-w-0 items-center gap-2 text-sm font-semibold">
            {conferindo ? 'Conferindo o cupom…' : `Cupom ${aplicado.codigo} aplicado`}
          </p>
          <button
            type="button"
            aria-label={`Remover o cupom ${aplicado.codigo}`}
            onClick={cupom.remover}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold underline decoration-2 underline-offset-4 hover:bg-fundo ${FOCO_LOJA}`}
          >
            Remover
          </button>
        </div>
      )}
    </div>
  );
}
