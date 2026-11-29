'use client';

import { useId } from 'react';

import { Botao } from '@/componentes/base/botao';
import { Folha, fecharFolha } from '@/componentes/base/folha';

interface PropriedadesDialogoBloqueioLoja {
  readonly nomeLoja: string;
  /** `true` pede a confirmação de bloquear; `false`, a de desbloquear. */
  readonly bloquear: boolean;
  /** O envio está em andamento: o botão fica travado (RNF10). */
  readonly ocupado: boolean;
  readonly aoConfirmar: () => void;
  readonly aoFechar: () => void;
}

const TEXTOS = {
  bloquear: {
    pergunta: 'Bloquear',
    explicacao:
      'O cardápio continua visível, mas o checkout fica desabilitado na hora e o painel do lojista fica somente leitura. O pagamento da mensalidade não desfaz este bloqueio.',
    acao: 'Bloquear',
    enviando: 'Bloqueando…',
  },
  desbloquear: {
    pergunta: 'Desbloquear',
    explicacao:
      'Ela volta à situação da assinatura. Se estiver sem pagamento há mais de 3 dias, continua bloqueada até o pagamento.',
    acao: 'Desbloquear',
    enviando: 'Desbloqueando…',
  },
} as const;

/** Confirmação de bloquear ou desbloquear uma loja (RF14): diz o que muda para o cliente e para o lojista. */
export function DialogoBloqueioLoja({
  nomeLoja,
  bloquear,
  ocupado,
  aoConfirmar,
  aoFechar,
}: PropriedadesDialogoBloqueioLoja) {
  const idTitulo = useId();
  const textos = TEXTOS[bloquear ? 'bloquear' : 'desbloquear'];
  return (
    <Folha idTitulo={idTitulo} aoFechar={aoFechar}>
      <div className="flex flex-col gap-5 overflow-y-auto p-5 md:p-8">
        <div className="flex flex-col gap-2">
          <h2 id={idTitulo} className="font-titulo text-2xl font-extrabold tracking-tight break-words">
            {textos.pergunta} a loja {nomeLoja}?
          </h2>
          <p className="leading-relaxed text-texto-suave">{textos.explicacao}</p>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Botao variante="secundario" onClick={fecharFolha}>
            Voltar
          </Botao>
          <Botao
            variante={bloquear ? 'perigo' : 'primario'}
            onClick={aoConfirmar}
            textoCarregando={ocupado ? textos.enviando : undefined}
          >
            {textos.acao}
          </Botao>
        </div>
      </div>
    </Folha>
  );
}
