import { Botao } from '@/componentes/base/botao';
import { juntarClasses } from '@/utilitarios/juntar-classes';

interface PropriedadesBarraAlteracoes {
  readonly visivel: boolean;
  readonly salvando: boolean;
  /** Por que a última tentativa não salvou; some ao corrigir. */
  readonly erro?: string;
  readonly aoDescartar: () => void;
}

/**
 * "Você tem alterações não salvas", fixa no pé da tela (R6-11). Fica sempre no formulário, para entrar e sair com
 * movimento; escondida, ninguém a alcança pelo teclado nem pelo leitor de tela.
 */
export function BarraAlteracoes({ visivel, salvando, erro, aoDescartar }: PropriedadesBarraAlteracoes) {
  return (
    <div
      role="region"
      aria-label="Alterações não salvas"
      aria-hidden={!visivel}
      inert={!visivel}
      className={juntarClasses(
        'fixed inset-x-4 bottom-5 z-30 mx-auto flex max-w-2xl flex-col gap-3 rounded-2xl border border-borda bg-superficie p-4 shadow-lg transition-all duration-200 ease-out motion-reduce:transition-none',
        !visivel && 'invisible translate-y-6 opacity-0',
      )}
    >
      {erro !== undefined && (
        <p role="alert" className="rounded-xl border border-erro/40 bg-erro-fundo px-4 py-3 text-sm font-medium text-erro">
          {erro}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p role="status" className="flex items-center gap-2.5 text-base font-semibold">
          <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-alerta" />
          Você tem alterações não salvas
        </p>
        <div className="flex gap-2">
          <Botao variante="secundario" disabled={!visivel || salvando} onClick={aoDescartar} className="px-4 max-sm:shrink-0 max-sm:px-3">
            Descartar
          </Botao>
          <Botao type="submit" disabled={!visivel} textoCarregando={salvando ? 'Salvando…' : undefined} className="px-4 whitespace-nowrap max-sm:grow max-sm:px-3">
            Salvar alterações
          </Botao>
        </div>
      </div>
    </div>
  );
}
