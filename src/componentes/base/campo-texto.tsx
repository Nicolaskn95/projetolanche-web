import type { InputHTMLAttributes } from 'react';

import { juntarClasses } from '@/utilitarios/juntar-classes';

import { ESTILO_CONTROLE, MolduraCampo, type PropriedadesMolduraCampo } from './moldura-campo';

type PropriedadesCampoTexto = PropriedadesMolduraCampo &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'name' | 'aria-invalid' | 'className'>;

/** Campo de texto de uma linha, com rótulo, dica e erro. */
export function CampoTexto({ rotulo, nome, dica, erro, className, rotuloOculto, ...entrada }: PropriedadesCampoTexto) {
  return (
    <MolduraCampo rotulo={rotulo} nome={nome} dica={dica} erro={erro} className={className} rotuloOculto={rotuloOculto}>
      {(ligacao) => <input {...ligacao} className={juntarClasses('min-h-12', ESTILO_CONTROLE)} {...entrada} />}
    </MolduraCampo>
  );
}
