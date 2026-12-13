import type { InputHTMLAttributes } from 'react';

import { juntarClasses } from '@/utilitarios/juntar-classes';

import { ESTILO_CONTROLE, MolduraCampo, type PropriedadesMolduraCampo } from './moldura-campo';

type PropriedadesCampoTexto = PropriedadesMolduraCampo &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'name' | 'aria-invalid' | 'className' | 'readOnly'> & {
    /** Preenchido pelo sistema (ex: a rua que veio do CEP): mostra e envia o valor, mas não deixa digitar. */
    readonly travado?: boolean;
  };

const ESTILO_TRAVADO = 'read-only:cursor-default read-only:bg-fundo read-only:text-texto-suave';

/** Campo de texto de uma linha, com rótulo, dica e erro. */
export function CampoTexto({ rotulo, nome, dica, erro, className, rotuloOculto, travado, ...entrada }: PropriedadesCampoTexto) {
  return (
    <MolduraCampo rotulo={rotulo} nome={nome} dica={dica} erro={erro} className={className} rotuloOculto={rotuloOculto}>
      {(ligacao) => <input {...ligacao} readOnly={travado} className={juntarClasses('min-h-12', ESTILO_CONTROLE, travado && ESTILO_TRAVADO)} {...entrada} />}
    </MolduraCampo>
  );
}
