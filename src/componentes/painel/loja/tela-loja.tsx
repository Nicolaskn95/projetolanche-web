'use client';

import { type FormEvent, type ReactNode, useEffect, useEffectEvent, useRef } from 'react';

import { Abas, type MarcaAba } from '@/componentes/base/abas';
import { AvisoFlutuante } from '@/componentes/base/aviso-flutuante';
import { CaixaMensagem } from '@/componentes/base/caixa-mensagem';
import type { LojaPainel } from '@/contratos';
import { type EdicaoLoja, useEdicaoLoja } from '@/ganchos/use-edicao-loja';
import { obterLoja } from '@/servicos/lojas.servico';
import { ABAS_LOJA, type AbaLoja, NOMES_ABAS } from '@/utilitarios/rascunho-loja';

import { AreaAlteravel } from '../area-alteravel';
import { useEntregarLoja } from '../loja-do-painel';
import { useSomenteLeitura } from '../situacao-loja';
import { TelaDoPainel } from '../tela-do-painel';
import { BarraAlteracoes } from './barra-alteracoes';
import { CartaoAceite } from './cartao-aceite';
import { CartaoContato } from './cartao-contato';
import { ANCORA_ENDERECO, CartaoEndereco } from './cartao-endereco';
import { CartaoHorarios } from './cartao-horarios';
import { CartaoPausa } from './cartao-pausa';
import { CartaoRegrasPedido } from './cartao-regras-pedido';

const DUAS_COLUNAS = 'grid items-start gap-6 lg:grid-cols-2 lg:gap-8';

/** Aba de um cartão só: a linha de campos não se estica pela tela larga. */
const UMA_COLUNA = 'max-w-3xl';

/** Espaço que sobra em volta do campo ao rolar até ele: embaixo, a barra de alterações com erro; em cima, a barra do painel. */
const FOLGA_DO_CAMPO = '[&_input]:scroll-mt-28 [&_input]:scroll-mb-72 sm:[&_input]:scroll-mb-60';

/** Primeiro campo do cartão Endereço: alvo do aviso de loja sem endereço. */
const CAMPO_CEP = 'endereco.cep';

/** Os links para o ponto da loja (`/painel/loja#contato-e-endereco`) abrem direto na aba do endereço. */
function abaDoLink(): AbaLoja {
  return window.location.hash === `#${ANCORA_ENDERECO}` ? 'endereco' : 'dados';
}

function marcaDaAba(aba: AbaLoja, { abasComErro, abasMudadas }: EdicaoLoja): MarcaAba | undefined {
  if (abasComErro.has(aba)) {
    return 'erro';
  }
  return abasMudadas.has(aba) ? 'alterada' : undefined;
}

/**
 * A loja da sessão: a pausa (RF24), que vale na hora, e quatro abas com um "Salvar alterações" só (R6-11): contato
 * (RF23), regras e aceite do pedido (RF25, RF37, item 14), horário (RF23) e endereço (RF23, RF11).
 */
export function TelaLoja() {
  const entregarLoja = useEntregarLoja();
  return (
    <TelaDoPainel
      titulo="Sua loja"
      descricao="Se a loja está recebendo pedidos, as regras de cada pedido, como o cliente fala com você, onde a loja fica e quando ela atende."
      buscar={obterLoja}
      textoCarregando="Carregando os dados da loja…"
      tituloFalha="Não foi possível abrir os dados da loja"
    >
      {(loja, { atualizar }) => (
        <ConteudoLoja
          loja={loja}
          trocarLoja={(mudar) => {
            atualizar(mudar);
            entregarLoja(mudar(loja));
          }}
        />
      )}
    </TelaDoPainel>
  );
}

interface PropriedadesConteudoLoja {
  readonly loja: LojaPainel;
  readonly trocarLoja: (mudar: (atual: LojaPainel) => LojaPainel) => void;
}

function ConteudoLoja({ loja, trocarLoja }: PropriedadesConteudoLoja) {
  const somenteLeitura = useSomenteLeitura();
  const edicao = useEdicaoLoja(loja, trocarLoja, abaDoLink());
  return (
    <div className="flex flex-col gap-6 pb-40 sm:pb-28 lg:gap-8">
      {loja.endereco === null && (
        // Loja sem endereço não recebe pedidos (dúvida E2-9); o aviso some ao salvar o endereço.
        <CaixaMensagem
          tom="alerta"
          titulo="Falta o endereço da loja"
          texto="A loja não recebe pedidos até o endereço ser preenchido. Preencha na aba Endereço e salve as alterações."
          acao={{
            rotulo: 'Ir para o endereço',
            href: `#${ANCORA_ENDERECO}`,
            aoClicar: (evento) => {
              evento.preventDefault();
              edicao.irPara(CAMPO_CEP);
            },
          }}
        />
      )}
      <AreaAlteravel>
        <CartaoPausa loja={loja} aoMudar={({ pausada }) => trocarLoja((atual) => ({ ...atual, pausada }))} />
      </AreaAlteravel>
      <FormularioDaLoja edicao={edicao}>
        <Abas
          rotulo="Partes da loja"
          abas={ABAS_LOJA.map((id) => ({ id, nome: NOMES_ABAS[id], marca: marcaDaAba(id, edicao) }))}
          atual={edicao.aba}
          aoEscolher={edicao.setAba}
        >
          <fieldset disabled={somenteLeitura} className="m-0 min-w-0 border-0 p-0">
            <ConteudoDaAba loja={loja} edicao={edicao} />
          </fieldset>
        </Abas>
      </FormularioDaLoja>
      <AvisoFlutuante aviso={edicao.salvo} texto="Alterações salvas." aoTerminar={edicao.esquecerSalvo} />
    </div>
  );
}

function ConteudoDaAba({ loja, edicao }: { readonly loja: LojaPainel; readonly edicao: EdicaoLoja }) {
  switch (edicao.aba) {
    case 'dados':
      return (
        <div className={UMA_COLUNA}>
          <CartaoContato edicao={edicao} />
        </div>
      );
    case 'pedidos':
      return (
        <div className={DUAS_COLUNAS}>
          <CartaoRegrasPedido edicao={edicao} />
          <CartaoAceite edicao={edicao} />
        </div>
      );
    case 'funcionamento':
      return (
        <div className={UMA_COLUNA}>
          <CartaoHorarios edicao={edicao} />
        </div>
      );
    default:
      return (
        <div className={UMA_COLUNA}>
          <CartaoEndereco loja={loja} edicao={edicao} />
        </div>
      );
  }
}

/** O formulário das abas: o foco vai para o campo pedido, e para a aba aberta quando a barra some com ele. */
function FormularioDaLoja({ edicao, children }: { readonly edicao: EdicaoLoja; readonly children: ReactNode }) {
  const formulario = useRef<HTMLFormElement>(null);
  const { foco, salvo, temMudancas, aba } = edicao;

  useEffect(() => {
    if (foco !== null) {
      (formulario.current!.elements.namedItem(foco.campo) as HTMLElement).focus();
    }
  }, [foco]);

  function focarAba() {
    document.getElementById(`aba-${aba}`)!.focus({ preventScroll: true });
  }

  const depoisDeSalvar = useEffectEvent(() => {
    // Quem salvou com Enter continua no campo; quem usou o botão da barra, que sumiu, vai para a aba.
    if (!formulario.current!.querySelector('[role="tabpanel"]')!.contains(document.activeElement)) {
      focarAba();
    }
  });
  useEffect(() => {
    if (salvo !== null) {
      depoisDeSalvar();
    }
  }, [salvo]);

  // A barra surge, ou cresce com a mensagem de erro, por cima do fim da tela: o campo em uso sai de baixo dela.
  const mensagemErro = edicao.mensagemErro;
  useEffect(() => {
    if (document.activeElement instanceof HTMLInputElement) {
      document.activeElement.scrollIntoView({ block: 'nearest' });
    }
  }, [temMudancas, mensagemErro, foco]);

  async function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    await edicao.salvar();
  }

  return (
    <form ref={formulario} noValidate aria-label="Loja" className={FOLGA_DO_CAMPO} onSubmit={(evento) => void aoEnviar(evento)}>
      {children}
      <BarraAlteracoes
        visivel={temMudancas}
        salvando={edicao.salvando}
        erro={mensagemErro}
        aoDescartar={() => {
          edicao.descartar();
          focarAba();
        }}
      />
    </form>
  );
}
