'use client';

import { obterLoja } from '@/servicos/lojas.servico';

import { TelaDoPainel } from '../tela-do-painel';
import { FormularioDadosLoja } from './formulario-dados-loja';
import { FormularioHorariosLoja } from './formulario-horarios-loja';

/** Dados e horários da loja da sessão (RF23). Busca a loja ao abrir; cada parte salva sozinha. */
export function TelaLoja() {
  return (
    <TelaDoPainel
      titulo="Sua loja"
      descricao="Como o cliente fala com você, onde a loja fica e quando ela atende."
      buscar={obterLoja}
      textoCarregando="Carregando os dados da loja…"
      tituloFalha="Não foi possível abrir os dados da loja"
    >
      {(loja) => (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
          <FormularioDadosLoja loja={loja} />
          <FormularioHorariosLoja inicial={loja.horarios} />
        </div>
      )}
    </TelaDoPainel>
  );
}
