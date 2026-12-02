import { COR_PRINCIPAL_PADRAO } from '@/contratos';
import { formatarCentavos } from '@/utilitarios/dinheiro';

import {
  type ConfiguracaoCardapioPrevia,
  CORES_PREVIA,
  type CorPreviaId,
  MINIMOS_PEDIDO,
  TEMPOS_ENTREGA,
} from './dados-simulador';

interface PropriedadesPainelControle {
  readonly config: ConfiguracaoCardapioPrevia;
  readonly aoAlterarNome: (nome: string) => void;
  readonly aoEscolherCorPreset: (corId: CorPreviaId) => void;
  readonly aoEscolherCorCustomizada: (cor: string) => void;
  readonly aoAlternarAberta: () => void;
  readonly aoAlterarTempo: (minutos: number) => void;
  readonly aoAlterarMinimo: (centavos: number) => void;
  readonly aoAlternarEsgotado: () => void;
}

function classeBotaoOpcao(ativo: boolean): string {
  return ativo
    ? 'border-site-cobalto bg-site-cobalto text-white'
    : 'border-site-cinza-borda bg-site-fundo text-site-texto hover:border-site-cobalto';
}

function rotuloMinimo(centavos: number): string {
  return centavos === 0 ? 'Sem mínimo' : formatarCentavos(centavos);
}

/** Controles interativos para personalizar o cardápio da prévia na hora. */
export function PainelControleSimulador({
  config,
  aoAlterarNome,
  aoEscolherCorPreset,
  aoEscolherCorCustomizada,
  aoAlternarAberta,
  aoAlterarTempo,
  aoAlterarMinimo,
  aoAlternarEsgotado,
}: PropriedadesPainelControle) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-site-cinza-borda bg-site-superficie p-4 text-site-texto sm:p-5">
      <div>
        <p className="font-titulo text-base font-bold text-site-texto">
          Personalize seu cardápio agora
        </p>
        <p className="text-xs text-site-texto-suave">
          Teste ao vivo sem cadastro. As mudanças aparecem na hora no celular ao lado.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="simulador-nome-loja" className="text-xs font-semibold text-site-texto">
          Nome da lanchonete
        </label>
        <input
          id="simulador-nome-loja"
          type="text"
          value={config.nome}
          maxLength={32}
          autoComplete="off"
          onChange={(evento) => aoAlterarNome(evento.target.value)}
          className="min-h-10 w-full rounded-xl border border-site-cinza-borda bg-site-fundo px-3 text-sm text-site-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-site-eletrico"
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-site-texto">Cor da marca</span>
        <div className="flex flex-wrap items-center gap-2">
          {CORES_PREVIA.map((cor) => {
            const selecionada = config.corCustomizada === null && config.corId === cor.id;
            return (
              <button
                key={cor.id}
                type="button"
                aria-label={`Cor ${cor.rotulo}`}
                aria-pressed={selecionada}
                onClick={() => aoEscolherCorPreset(cor.id)}
                className={`${cor.classeCss} size-8 cursor-pointer rounded-full bg-principal transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-site-eletrico ${
                  selecionada ? 'ring-2 ring-site-texto ring-offset-2 ring-offset-site-superficie' : ''
                }`}
              />
            );
          })}
          <input
            type="color"
            aria-label="Escolher outra cor"
            value={(
              config.corCustomizada === null ? COR_PRINCIPAL_PADRAO : config.corCustomizada
            ).toLowerCase()}
            onChange={(evento) => aoEscolherCorCustomizada(evento.target.value)}
            className="size-8 cursor-pointer rounded-full border border-site-cinza-borda bg-site-fundo p-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-site-eletrico"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-site-texto">Tempo de entrega</span>
        <div className="flex flex-wrap gap-2">
          {TEMPOS_ENTREGA.map((minutos) => (
            <button
              key={minutos}
              type="button"
              aria-pressed={config.tempoEntregaMinutos === minutos}
              onClick={() => aoAlterarTempo(minutos)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-site-eletrico ${classeBotaoOpcao(
                config.tempoEntregaMinutos === minutos,
              )}`}
            >
              {minutos} min
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-site-texto">Pedido mínimo</span>
        <div className="flex flex-wrap gap-2">
          {MINIMOS_PEDIDO.map((centavos) => (
            <button
              key={centavos}
              type="button"
              aria-pressed={config.pedidoMinimoCentavos === centavos}
              onClick={() => aoAlterarMinimo(centavos)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-site-eletrico ${classeBotaoOpcao(
                config.pedidoMinimoCentavos === centavos,
              )}`}
            >
              {rotuloMinimo(centavos)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          aria-pressed={!config.aberta}
          onClick={aoAlternarAberta}
          className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-site-eletrico ${classeBotaoOpcao(
            !config.aberta,
          )}`}
        >
          {config.aberta ? 'Pausar pedidos' : 'Pedidos pausados'}
        </button>
        <button
          type="button"
          aria-pressed={config.itemEsgotado}
          onClick={aoAlternarEsgotado}
          className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-site-eletrico ${classeBotaoOpcao(
            config.itemEsgotado,
          )}`}
        >
          {config.itemEsgotado ? 'Batata esgotada' : 'Marcar batata esgotada'}
        </button>
      </div>
    </div>
  );
}
