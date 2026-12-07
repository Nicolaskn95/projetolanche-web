'use client';

import { type RefObject, useState } from 'react';

import { SEM_NUMERO } from '@/contratos';
import { juntarClasses } from '@/utilitarios/juntar-classes';
import { numeroEnderecoGravado, somenteDigitosDoNumero } from '@/utilitarios/mascaras';

import { ESTILO_CONTROLE, MolduraCampo, type PropriedadesMolduraCampo } from './moldura-campo';

interface PropriedadesCampoNumeroEndereco extends PropriedadesMolduraCampo {
  /** `''`, só dígitos ou `S/N` (`SEM_NUMERO`). Sem `valor`, o campo guarda o que foi digitado. */
  readonly valor?: string;
  /** Número já gravado: texto livre de antes da rc.3 volta vazio (resposta R3-4 (b)). */
  readonly valorInicial?: string;
  readonly aoMudar?: (valor: string) => void;
  readonly referencia?: RefObject<HTMLInputElement | null>;
}

/**
 * Número do endereço: só dígitos (até 10) e a caixa "Sem número". Marcada, o campo fica desabilitado e
 * vazio, e o formulário recebe `S/N` (um campo oculto, já que o desabilitado não é enviado).
 */
export function CampoNumeroEndereco({
  rotulo,
  nome,
  dica,
  erro,
  className,
  valor,
  valorInicial = '',
  aoMudar,
  referencia,
}: PropriedadesCampoNumeroEndereco) {
  const [interno, setInterno] = useState(() => numeroEnderecoGravado(valorInicial));
  const atual = valor === undefined ? interno : valor;
  const semNumero = atual === SEM_NUMERO;

  function mudar(novo: string) {
    setInterno(novo);
    aoMudar?.(novo);
  }

  return (
    <MolduraCampo rotulo={rotulo} nome={nome} dica={dica} erro={erro} className={className}>
      {(ligacao) => (
        <>
          <input
            {...ligacao}
            ref={referencia}
            className={juntarClasses('min-h-12', ESTILO_CONTROLE)}
            inputMode="numeric"
            autoComplete="off"
            maxLength={10}
            disabled={semNumero}
            value={semNumero ? '' : atual}
            onChange={(evento) => mudar(somenteDigitosDoNumero(evento.target.value))}
          />
          {semNumero && <input type="hidden" name={nome} value={SEM_NUMERO} />}
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={semNumero}
              onChange={(evento) => mudar(evento.target.checked ? SEM_NUMERO : '')}
              className="size-5 shrink-0 cursor-pointer accent-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto"
            />
            Sem número
          </label>
        </>
      )}
    </MolduraCampo>
  );
}
