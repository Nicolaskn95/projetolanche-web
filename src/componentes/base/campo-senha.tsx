'use client';

import { type InputHTMLAttributes, useState } from 'react';

import { juntarClasses } from '@/utilitarios/juntar-classes';

import { ESTILO_CONTROLE, MolduraCampo, type PropriedadesMolduraCampo } from './moldura-campo';

type PropriedadesCampoSenha = PropriedadesMolduraCampo &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'name' | 'aria-invalid' | 'className' | 'type'>;

function IconeOlho({ aberto }: { readonly aberto: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5 fill-none stroke-current"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {!aberto && <path d="M4 4l16 16" />}
    </svg>
  );
}

/** Campo de senha com botão de olho para mostrar ou ocultar o texto (só visual). */
export function CampoSenha({ rotulo, nome, dica, erro, className, ...entrada }: PropriedadesCampoSenha) {
  const [visivel, definirVisivel] = useState(false);

  return (
    <MolduraCampo rotulo={rotulo} nome={nome} dica={dica} erro={erro} className={className}>
      {(ligacao) => (
        <div className="relative">
          <input
            {...ligacao}
            {...entrada}
            type={visivel ? 'text' : 'password'}
            className={juntarClasses('min-h-12 pr-14', ESTILO_CONTROLE)}
          />
          <button
            type="button"
            aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
            aria-pressed={visivel}
            onClick={() => definirVisivel((atual) => !atual)}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-xl text-texto-suave hover:text-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto/30"
          >
            <IconeOlho aberto={visivel} />
          </button>
        </div>
      )}
    </MolduraCampo>
  );
}
