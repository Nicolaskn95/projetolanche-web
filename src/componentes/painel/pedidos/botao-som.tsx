import { Botao } from '@/componentes/base/botao';

/**
 * O ícone de som no topo dos pedidos, depois da escolha no aviso da casca: liga e desliga o som de todos os
 * alertas da tela. Desligado, o ícone fica riscado e o texto "Som desligado" aparece junto.
 */
export function BotaoSom({ ligado, aoAlternar }: { readonly ligado: boolean; readonly aoAlternar: () => void }) {
  return (
    <div className="flex items-center gap-3 self-end">
      {!ligado && <p className="text-sm font-semibold text-texto-suave">Som desligado</p>}
      <Botao
        variante="secundario"
        aria-pressed={!ligado}
        aria-label={ligado ? 'Desligar som' : 'Ligar som'}
        onClick={aoAlternar}
        className="size-12 px-0"
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-6 shrink-0 fill-current">
          <path d="M9.4 3.2a.75.75 0 0 1 1.1.66v12.28a.75.75 0 0 1-1.1.66L5.3 14H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h2.3l4.1-2.8Z" />
          {ligado ? (
            <path d="M13.5 6.3a.75.75 0 0 1 1.06.04 5.5 5.5 0 0 1 0 7.32.75.75 0 1 1-1.1-1.02 4 4 0 0 0 0-5.28.75.75 0 0 1 .04-1.06Z" />
          ) : (
            <path d="M3.3 2.6a.75.75 0 0 1 1.06 0l12.1 12.1a.75.75 0 1 1-1.06 1.06L3.3 3.66a.75.75 0 0 1 0-1.06Z" />
          )}
        </svg>
      </Botao>
    </div>
  );
}
