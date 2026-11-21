'use client';

import { useState } from 'react';

import type { ZonaEntrega } from '@/contratos';
import { useFocoDeVolta } from '@/ganchos/use-foco-de-volta';
import { atualizarZonaEntrega } from '@/servicos/entregas.servico';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { nomeDaZona } from '@/utilitarios/zonas-entrega';

import { BotaoLinha } from '../cardapio/botao-linha';
import { ConfirmacaoExclusao } from '../cardapio/confirmacao-exclusao';
import { FormularioZona } from './formulario-zona';

type Modo = 'vendo' | 'editando' | 'confirmando';

/** O botão que recebe o foco quando a linha volta a mostrar a zona. */
type BotaoDeVolta = 'editar' | 'excluir';

interface PropriedadesLinhaZona {
  readonly zona: ZonaEntrega;
  /** Outra ação da lista está em andamento. */
  readonly ocupado: boolean;
  readonly aoSalvar: (zona: ZonaEntrega) => void;
  /** Resolve com `true` se a zona foi excluída. */
  readonly aoExcluir: (zona: ZonaEntrega) => Promise<boolean>;
}

/** A taxa como o cliente vai pagar: em reais, ou "Grátis" quando é zero. */
function Taxa({ centavos }: { readonly centavos: number }) {
  return (
    <p className="font-titulo text-xl font-bold tabular-nums md:text-2xl">
      {centavos === 0 ? 'Grátis' : formatarCentavos(centavos)}
    </p>
  );
}

/**
 * Uma zona na lista: o bairro e a cidade como a API guardou, a taxa em destaque e as ações.
 * Editar e excluir acontecem na própria linha; ao voltar, o foco volta ao botão que os abriu.
 */
export function LinhaZona({ zona, ocupado, aoSalvar, aoExcluir }: PropriedadesLinhaZona) {
  const [modo, setModo] = useState<Modo>('vendo');
  const { marcar, refDeVolta } = useFocoDeVolta<BotaoDeVolta>();
  const nome = nomeDaZona(zona);

  function voltar(botao: BotaoDeVolta) {
    marcar(botao);
    setModo('vendo');
  }

  async function confirmarExclusao() {
    if (!(await aoExcluir(zona))) {
      voltar('excluir');
    }
  }

  if (modo === 'editando') {
    return (
      <li aria-label={nome} className="rounded-xl border border-texto bg-superficie p-4">
        <FormularioZona
          nome={`Editar ${nome}`}
          rotuloBotao="Salvar bairro"
          zona={zona}
          focarAoAbrir
          salvar={(token, entrada) => atualizarZonaEntrega(token, zona.id, entrada)}
          aoConcluir={(salva) => {
            aoSalvar(salva);
            voltar('editar');
          }}
        >
          <BotaoLinha travado={false} className="min-h-12" onClick={() => voltar('editar')}>
            Cancelar
          </BotaoLinha>
        </FormularioZona>
      </li>
    );
  }

  return (
    <li
      aria-label={nome}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 rounded-xl border border-borda bg-superficie p-4 md:grid-cols-[minmax(0,1fr)_auto_auto]"
    >
      <div className="min-w-0">
        <p className="text-lg font-semibold break-words">{zona.bairro}</p>
        <p className="text-sm break-words text-texto-suave">{zona.cidade}</p>
      </div>
      <Taxa centavos={zona.taxa} />
      {modo === 'confirmando' ? (
        <ConfirmacaoExclusao
          pergunta="Excluir este bairro?"
          className="col-span-full"
          ocupado={ocupado}
          aoConfirmar={() => void confirmarExclusao()}
          aoCancelar={() => voltar('excluir')}
        />
      ) : (
        <div className="col-span-full grid grid-cols-2 gap-2 md:col-span-1 md:flex">
          <BotaoLinha
            ref={refDeVolta('editar')}
            travado={ocupado}
            aria-label={`Editar ${nome}`}
            onClick={() => setModo('editando')}
          >
            Editar
          </BotaoLinha>
          <BotaoLinha
            ref={refDeVolta('excluir')}
            travado={ocupado}
            aria-label={`Excluir ${nome}`}
            onClick={() => setModo('confirmando')}
          >
            Excluir
          </BotaoLinha>
        </div>
      )}
    </li>
  );
}
