import type { SelectHTMLAttributes } from 'react';

import { juntarClasses } from '@/utilitarios/juntar-classes';

import { ESTILO_CONTROLE, MolduraCampo, type PropriedadesMolduraCampo } from './moldura-campo';

type PropriedadesCampoSelecao = PropriedadesMolduraCampo &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'name' | 'aria-invalid' | 'className'>;

/** Lista de escolha com rótulo, dica e erro; as opções são os `<option>` filhos. */
export function CampoSelecao({ rotulo, nome, dica, erro, className, children, ...entrada }: PropriedadesCampoSelecao) {
  return (
    <MolduraCampo rotulo={rotulo} nome={nome} dica={dica} erro={erro} className={className}>
      {(ligacao) => (
        <select {...ligacao} className={juntarClasses('min-h-12 cursor-pointer', ESTILO_CONTROLE)} {...entrada}>
          {children}
        </select>
      )}
    </MolduraCampo>
  );
}
