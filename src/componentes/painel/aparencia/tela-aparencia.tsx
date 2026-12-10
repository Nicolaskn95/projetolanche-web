'use client';

import { useState } from 'react';

import type { LojaPainel } from '@/contratos';
import { CONSULTA_DESKTOP, useTelaLarga } from '@/ganchos/use-tela-larga';
import { obterLoja } from '@/servicos/lojas.servico';

import { AreaAlteravel } from '../area-alteravel';
import { useEntregarLoja } from '../loja-do-painel';
import { TelaDoPainel } from '../tela-do-painel';
import { FormularioCapa } from './formulario-capa';
import { FormularioCor } from './formulario-cor';
import { FormularioEstiloCabecalho } from './formulario-estilo-cabecalho';
import { FormularioLogo } from './formulario-logo';
import { FormularioPadraoFundo } from './formulario-padrao-fundo';
import { PreviaCardapio } from './previa-cardapio';
import { PreviaFlutuante } from './previa-flutuante';

interface PropriedadesConteudo {
  readonly loja: LojaPainel;
  readonly trocarLoja: (loja: LojaPainel) => void;
}

/** Os formulários e a prévia, que acompanha a cor, o estilo e o padrão de fundo antes mesmo de salvar. */
function ConteudoAparencia({ loja, trocarLoja }: PropriedadesConteudo) {
  const [corPrevia, setCorPrevia] = useState(loja.corPrincipal);
  const [padraoPrevia, setPadraoPrevia] = useState(loja.padraoFundo);
  const [estiloPrevia, setEstiloPrevia] = useState(loja.estiloCabecalho);
  const desktop = useTelaLarga(CONSULTA_DESKTOP);
  const dadosPrevia = {
    nome: loja.nome,
    logoUrl: loja.logoUrl,
    corPrincipal: corPrevia,
    padraoFundo: padraoPrevia,
    estiloCabecalho: estiloPrevia,
    capaUrl: loja.capaUrl,
  };

  return (
    <>
      <div className="grid items-start gap-6 pb-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-8 lg:pb-0">
        <AreaAlteravel>
          <div className="flex flex-col gap-6">
            <FormularioLogo loja={loja} aoMudarLoja={trocarLoja} />
            <FormularioCapa loja={loja} aoMudarLoja={trocarLoja} />
            <FormularioEstiloCabecalho
              corPrincipal={corPrevia}
              estiloEscolhido={estiloPrevia}
              aoEscolher={setEstiloPrevia}
              aoSalvar={trocarLoja}
            />
            <FormularioCor
              loja={loja}
              corValida={corPrevia}
              aoEscolherCor={setCorPrevia}
              aoSalvar={trocarLoja}
            />
            <FormularioPadraoFundo
              corPrincipal={corPrevia}
              padraoEscolhido={padraoPrevia}
              aoEscolher={setPadraoPrevia}
              aoSalvar={trocarLoja}
            />
          </div>
        </AreaAlteravel>
        {desktop && <PreviaCardapio {...dadosPrevia} />}
      </div>
      {!desktop && <PreviaFlutuante {...dadosPrevia} />}
    </>
  );
}

/** Logo e cor principal do cardápio da loja da sessão (RF12), com prévia. */
export function TelaAparencia() {
  const entregarLoja = useEntregarLoja();
  return (
    <TelaDoPainel
      titulo="Aparência"
      descricao="O logo, a capa, o cabeçalho, a cor e o fundo que o cliente vê no seu cardápio."
      buscar={obterLoja}
      textoCarregando="Carregando a aparência da loja…"
      tituloFalha="Não foi possível abrir a aparência da loja"
    >
      {(loja, { atualizar }) => (
        <ConteudoAparencia loja={loja} trocarLoja={(salva) => {
          atualizar(() => salva);
          entregarLoja(salva);
        }} />
      )}
    </TelaDoPainel>
  );
}
