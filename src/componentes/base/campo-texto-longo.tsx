import type { TextareaHTMLAttributes } from 'react';

import { juntarClasses } from '@/utilitarios/juntar-classes';

import { ESTILO_CONTROLE, MolduraCampo, type PropriedadesMolduraCampo } from './moldura-campo';

type PropriedadesCampoTextoLongo = PropriedadesMolduraCampo &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'name' | 'aria-invalid' | 'className'>;

/** Caixa de texto de várias linhas (ex: descrição), com rótulo, dica e erro. */
export function CampoTextoLongo({ rotulo, nome, dica, contador, erro, className, ...entrada }: PropriedadesCampoTextoLongo) {
  return (
    <MolduraCampo rotulo={rotulo} nome={nome} dica={dica} contador={contador} erro={erro} className={className}>
      {(ligacao) => (
        <textarea {...ligacao} rows={3} className={juntarClasses('min-h-24 resize-y py-3', ESTILO_CONTROLE)} {...entrada} />
      )}
    </MolduraCampo>
  );
}
