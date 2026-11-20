'use client';

import { obterLoja } from '@/servicos/lojas.servico';

import { TelaDoPainel } from '../tela-do-painel';
import { AvisoSemEndereco } from './aviso-sem-endereco';
import { CartaoPausa } from './cartao-pausa';
import { FormularioDadosLoja } from './formulario-dados-loja';
import { FormularioHorariosLoja } from './formulario-horarios-loja';
import { FormularioRegrasPedido } from './formulario-regras-pedido';

/**
 * A loja da sessão: pausa (RF24), regras de pedido (RF25), dados e horários (RF23). Busca a
 * loja ao abrir; cada parte salva sozinha e a resposta de cada uma vira a loja da tela, para
 * o aviso de loja sem endereço (E2-9) e a pausa mostrarem o estado salvo.
 */
export function TelaLoja() {
  return (
    <TelaDoPainel
      titulo="Sua loja"
      descricao="Se a loja está recebendo pedidos, as regras de cada pedido, como o cliente fala com você, onde a loja fica e quando ela atende."
      buscar={obterLoja}
      textoCarregando="Carregando os dados da loja…"
      tituloFalha="Não foi possível abrir os dados da loja"
    >
      {(loja, { atualizar }) => {
        const trocarLoja = (salva: typeof loja) => atualizar(() => salva);
        return (
          <div className="flex flex-col gap-6 lg:gap-8">
            {loja.endereco === null && <AvisoSemEndereco />}
            <CartaoPausa loja={loja} aoMudar={trocarLoja} />
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
              <div className="flex flex-col gap-6 lg:gap-8">
                <FormularioRegrasPedido loja={loja} aoSalvar={trocarLoja} />
                <FormularioDadosLoja loja={loja} aoSalvar={trocarLoja} />
              </div>
              <FormularioHorariosLoja inicial={loja.horarios} />
            </div>
          </div>
        );
      }}
    </TelaDoPainel>
  );
}
