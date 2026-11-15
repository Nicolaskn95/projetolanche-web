import { juntarClasses } from '@/utilitarios/juntar-classes';

import { BotaoLinha } from './botao-linha';

interface PropriedadesConfirmacao {
  /** A pergunta, dizendo o que se perde ao excluir. */
  readonly pergunta: string;
  readonly ocupado: boolean;
  readonly aoConfirmar: () => void;
  readonly aoCancelar: () => void;
  readonly className?: string;
}

/** A pergunta antes de excluir, com o foco em "Cancelar", a resposta segura. */
export function ConfirmacaoExclusao({ pergunta, ocupado, aoConfirmar, aoCancelar, className }: PropriedadesConfirmacao) {
  return (
    <div className={juntarClasses('flex flex-wrap items-center gap-2', className)}>
      <p className="text-sm font-semibold text-erro">{pergunta}</p>
      <BotaoLinha travado={ocupado} variante="perigo" onClick={aoConfirmar}>
        Confirmar exclusão
      </BotaoLinha>
      <BotaoLinha travado={false} autoFocus onClick={aoCancelar}>
        Cancelar
      </BotaoLinha>
    </div>
  );
}
