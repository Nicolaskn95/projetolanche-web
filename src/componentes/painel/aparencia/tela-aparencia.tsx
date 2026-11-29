'use client';

import { useState } from 'react';

import type { LojaPainel } from '@/contratos';
import { obterLoja } from '@/servicos/lojas.servico';

import { AreaAlteravel } from '../area-alteravel';
import { TelaDoPainel } from '../tela-do-painel';
import { FormularioCor } from './formulario-cor';
import { FormularioLogo } from './formulario-logo';
import { PreviaCardapio } from './previa-cardapio';

interface PropriedadesConteudo {
  readonly loja: LojaPainel;
  readonly trocarLoja: (loja: LojaPainel) => void;
}

/** Os dois formulários e a prévia, que acompanha a cor antes mesmo de ela ser salva. */
function ConteudoAparencia({ loja, trocarLoja }: PropriedadesConteudo) {
  const [corPrevia, setCorPrevia] = useState(loja.corPrincipal);
  return (
    <AreaAlteravel>
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-8">
      <div className="flex flex-col gap-6">
        <FormularioLogo loja={loja} aoMudarLoja={trocarLoja} />
        <FormularioCor
          loja={loja}
          corValida={corPrevia}
          aoEscolherCor={setCorPrevia}
          aoSalvar={trocarLoja}
        />
      </div>
      <div className="order-first lg:order-none">
        <PreviaCardapio nome={loja.nome} logoUrl={loja.logoUrl} corPrincipal={corPrevia} />
      </div>
    </div>
    </AreaAlteravel>
  );
}

/** Logo e cor principal do cardápio da loja da sessão (RF12), com prévia. */
export function TelaAparencia() {
  return (
    <TelaDoPainel
      titulo="Aparência"
      descricao="O logo e a cor que o cliente vê no seu cardápio."
      buscar={obterLoja}
      textoCarregando="Carregando a aparência da loja…"
      tituloFalha="Não foi possível abrir a aparência da loja"
    >
      {(loja, { atualizar }) => (
        <ConteudoAparencia loja={loja} trocarLoja={(salva) => atualizar(() => salva)} />
      )}
    </TelaDoPainel>
  );
}
