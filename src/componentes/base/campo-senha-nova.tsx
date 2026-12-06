'use client';

import { useState } from 'react';

import { REGRAS_FORCA_SENHA } from '@/contratos';

import { CampoSenha } from './campo-senha';
import type { PropriedadesMolduraCampo } from './moldura-campo';

type Propriedades = PropriedadesMolduraCampo & { readonly autoComplete?: string };

function atendidosPor(senha: string): readonly boolean[] {
  return REGRAS_FORCA_SENHA.map((regra) => regra.padrao.test(senha));
}

/** Texto do anúncio: só os critérios que mudaram entre duas digitações. */
function anunciarMudancas(antes: readonly boolean[], depois: readonly boolean[]): string {
  return REGRAS_FORCA_SENHA.flatMap((regra, indice) =>
    antes[indice] === depois[indice]
      ? []
      : [`${depois[indice] ? 'Atendido' : 'Pendente'}: ${regra.rotulo}`],
  ).join('. ');
}

function Marca({ atendido }: { readonly atendido: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`size-4 shrink-0 fill-none stroke-current ${atendido ? 'text-texto' : 'text-texto-suave'}`}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {atendido ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <circle cx="12" cy="12" r="8" />}
    </svg>
  );
}

/**
 * Campo de senha nova com o checklist de força (RF21). Os critérios vêm de
 * `REGRAS_FORCA_SENHA`; o envio continua barrado pelo `senhaSchema` do formulário.
 */
export function CampoSenhaNova({ autoComplete = 'new-password', ...moldura }: Propriedades) {
  const [atendidos, definirAtendidos] = useState<readonly boolean[]>(() => atendidosPor(''));
  const [anuncio, definirAnuncio] = useState('');

  function aoDigitar(senha: string) {
    const novos = atendidosPor(senha);
    definirAnuncio(anunciarMudancas(atendidos, novos));
    definirAtendidos(novos);
  }

  return (
    <div className="flex flex-col gap-3">
      <CampoSenha
        {...moldura}
        autoComplete={autoComplete}
        required
        onChange={(evento) => aoDigitar(evento.target.value)}
      />
      <ul className="flex flex-col gap-1 text-sm">
        {REGRAS_FORCA_SENHA.map((regra, indice) => (
          <li key={regra.chave} className="flex items-center gap-2">
            <Marca atendido={atendidos[indice]} />
            <span className={atendidos[indice] ? 'font-semibold text-texto' : 'text-texto-suave'}>{regra.rotulo}</span>
            <span className="sr-only">{atendidos[indice] ? 'Atendido' : 'Pendente'}</span>
          </li>
        ))}
      </ul>
      <p role="status" aria-live="polite" className="sr-only">
        {anuncio}
      </p>
    </div>
  );
}
