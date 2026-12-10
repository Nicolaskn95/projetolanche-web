'use client';

import type { MouseEvent, ReactNode } from 'react';

import { CaixaMensagem } from '@/componentes/base/caixa-mensagem';
import { obterLoja } from '@/servicos/lojas.servico';

import { AreaAlteravel } from '../area-alteravel';
import { useEntregarLoja } from '../loja-do-painel';
import { useSomenteLeitura } from '../situacao-loja';
import { TelaDoPainel } from '../tela-do-painel';
import { CartaoPausa } from './cartao-pausa';
import { ANCORA_CONTATO_ENDERECO, FormularioDadosLoja } from './formulario-dados-loja';
import { FormularioAceite } from './formulario-aceite';
import { FormularioHorariosLoja } from './formulario-horarios-loja';
import { FormularioRegrasPedido } from './formulario-regras-pedido';

const GRADE_DO_GRUPO = 'grid items-start gap-6 lg:grid-cols-2 lg:gap-8';

/**
 * Rola até o cartão "Contato e endereço" e leva o foco ao primeiro campo; com o painel somente leitura
 * (campos desabilitados) o foco vai para o título (S4-3). A rolagem é instantânea com `prefers-reduced-motion`.
 */
function irParaContatoEndereco(evento: MouseEvent<HTMLAnchorElement>, somenteLeitura: boolean) {
  const cartao = document.getElementById(ANCORA_CONTATO_ENDERECO);
  if (cartao === null) {
    return;
  }
  evento.preventDefault();
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  cartao.scrollIntoView({
    behavior: reduzido ? 'auto' : 'smooth',
    block: 'start',
  });
  const alvo = somenteLeitura ? `#${ANCORA_CONTATO_ENDERECO}-titulo` : 'input';
  cartao.querySelector<HTMLElement>(alvo)!.focus({ preventScroll: true });
}

function Grupo({ titulo, children }: { readonly titulo: string; readonly children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-titulo text-sm font-bold uppercase tracking-widest text-texto-suave">{titulo}</h2>
      <div className={GRADE_DO_GRUPO}>{children}</div>
    </div>
  );
}

/**
 * A loja da sessão: pausa (RF24), regras de pedido (RF25), aceite do pedido (RF37, item 14), dados e horários (RF23). Busca a
 * loja ao abrir; cada parte salva sozinha e a resposta de cada uma vira a loja da tela, para
 * o aviso de loja sem endereço (E2-9) e a pausa mostrarem o estado salvo.
 */
export function TelaLoja() {
  const somenteLeitura = useSomenteLeitura();
  const entregarLoja = useEntregarLoja();
  return (
    <TelaDoPainel
      titulo="Sua loja"
      descricao="Se a loja está recebendo pedidos, as regras de cada pedido, como o cliente fala com você, onde a loja fica e quando ela atende."
      buscar={obterLoja}
      textoCarregando="Carregando os dados da loja…"
      tituloFalha="Não foi possível abrir os dados da loja"
    >
      {(loja, { atualizar }) => {
        const trocarLoja = (salva: typeof loja) => {
          atualizar(() => salva);
          entregarLoja(salva);
        };
        return (
          <AreaAlteravel>
            <div className="flex flex-col gap-6 lg:gap-8">
              {loja.endereco === null && (
                // Loja sem endereço não recebe pedidos (dúvida E2-9); o aviso some ao salvar os dados com endereço.
                <CaixaMensagem
                  tom="alerta"
                  titulo="Falta o endereço da loja"
                  texto="A loja não recebe pedidos até o endereço ser preenchido. Preencha em Contato e endereço e salve os dados."
                  acao={{
                    rotulo: 'Ir para Contato e endereço',
                    href: `#${ANCORA_CONTATO_ENDERECO}`,
                    aoClicar: (evento) => irParaContatoEndereco(evento, somenteLeitura),
                  }}
                />
              )}
              <CartaoPausa loja={loja} aoMudar={trocarLoja} />
              <Grupo titulo="Pedidos">
                <FormularioRegrasPedido loja={loja} aoSalvar={trocarLoja} />
                <FormularioAceite loja={loja} aoSalvar={trocarLoja} />
              </Grupo>
              <Grupo titulo="Funcionamento e endereço">
                <FormularioHorariosLoja inicial={loja.horarios} />
                <FormularioDadosLoja loja={loja} aoSalvar={trocarLoja} />
              </Grupo>
            </div>
          </AreaAlteravel>
        );
      }}
    </TelaDoPainel>
  );
}
