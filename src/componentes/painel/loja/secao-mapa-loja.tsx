import type { Coordenadas } from '@/contratos';
import { Botao } from '@/componentes/base/botao';
import { Mapa } from '@/componentes/mapa/mapa';
import type { VisaoMapa } from '@/utilitarios/ponto-loja';

interface PropriedadesSecaoMapaLoja {
  readonly visao: VisaoMapa;
  readonly confirmado: boolean;
  readonly aoConfirmar: (confirmado: boolean) => void;
  readonly aoMoverPino: (coordenadas: Coordenadas) => void;
  readonly aoLocalizar: () => void;
  readonly localizando: boolean;
  /** O endereço da tela está completo: só então há o que localizar. */
  readonly podeLocalizar: boolean;
  /** Erro do campo `pontoLoja` (`PONTO_LOJA_OBRIGATORIO`), mostrado junto do mapa. */
  readonly erro?: string;
  /** Avisos de leitura (o ponto será apagado, valem o endereço e o pino anteriores), sempre visíveis. */
  readonly notas: readonly string[];
}

/** Mapa do endereço da loja: o lojista localiza, arrasta o pino até a porta e confirma (RF11, p11 e p12). */
export function SecaoMapaLoja({
  visao,
  confirmado,
  aoConfirmar,
  aoMoverPino,
  aoLocalizar,
  localizando,
  podeLocalizar,
  erro,
  notas,
}: PropriedadesSecaoMapaLoja) {
  return (
    <section aria-labelledby="mapa-loja-titulo" className="flex flex-col gap-4 border-t border-borda pt-6 sm:col-span-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h4 id="mapa-loja-titulo" className="font-titulo text-lg font-bold">
            Ponto da loja no mapa
          </h4>
          <p className="max-w-prose text-sm leading-relaxed text-texto-suave">
            Toque no mapa ou arraste o pino até a porta da loja. Com o pino no lugar certo, a entrega por raio mede a
            distância daí.
          </p>
        </div>
        <Botao
          variante="secundario"
          disabled={!podeLocalizar}
          onClick={aoLocalizar}
          textoCarregando={localizando ? 'Localizando…' : undefined}
          className="shrink-0"
        >
          Localizar no mapa
        </Botao>
      </div>
      <Mapa
        rotulo="Mapa do endereço da loja"
        rotuloPino="Pino da loja"
        centro={visao.centro}
        zoom={visao.zoom}
        pino={visao.pino === null ? undefined : { coordenadas: visao.pino, arrastavel: true }}
        aviso={visao.aviso}
        aoMoverPino={aoMoverPino}
        aoTocarMapa={aoMoverPino}
      />
      <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base font-semibold has-disabled:cursor-not-allowed has-disabled:opacity-60">
        <input
          type="checkbox"
          name="pontoLoja"
          checked={confirmado}
          disabled={visao.pino === null}
          aria-invalid={erro === undefined ? undefined : true}
          aria-describedby={erro === undefined ? undefined : 'mapa-loja-erro'}
          onChange={(evento) => aoConfirmar(evento.target.checked)}
          className="size-5 cursor-pointer accent-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto disabled:cursor-not-allowed"
        />
        Confirmo que o pino está na loja
      </label>
      {erro !== undefined && (
        <p id="mapa-loja-erro" role="alert" className="rounded-xl border border-erro/40 bg-erro-fundo px-4 py-3 text-sm font-medium text-erro">
          {erro}
        </p>
      )}
      {notas.map((nota) => (
        <p key={nota} className="text-sm text-texto-suave">
          {nota}
        </p>
      ))}
    </section>
  );
}
