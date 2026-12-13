'use client';

import { useRef, useState } from 'react';

import type { ConsultaCepPainel } from '@/contratos';
import { consultarCepPainel } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { somenteDigitos } from '@/utilitarios/formatar-contato';

type EnderecoDoCep = Extract<ConsultaCepPainel, { situacao: 'encontrado' }>['endereco'];

export type SituacaoCep = 'ocioso' | 'consultando' | 'nao_encontrado' | 'indisponivel';

/** O aviso de cada situação, para a pessoa seguir preenchendo na mão (item 12). */
export const AVISOS_CEP: Readonly<Record<SituacaoCep, string>> = {
  ocioso: '',
  consultando: 'Consultando o CEP…',
  nao_encontrado: 'CEP não encontrado. Preencha o endereço.',
  indisponivel: 'Não foi possível consultar o CEP agora. Preencha o endereço.',
};

const DIGITOS_CEP = 8;

/**
 * Consulta do CEP do endereço da loja (item 12, RF23): com os 8 dígitos digitados, pede o endereço ao
 * servidor, uma vez por CEP, e entrega o que ele achou. Nunca bloqueia o preenchimento manual.
 */
export function useConsultaCepLoja(aoEncontrar: (endereco: EnderecoDoCep) => void) {
  const { chamarAutenticado } = useSessao();
  const consultado = useRef<string | null>(null);
  const [situacao, setSituacao] = useState<SituacaoCep>('ocioso');

  function receber(cep: string, resposta: ConsultaCepPainel) {
    if (consultado.current !== cep) {
      return;
    }
    if (resposta.situacao === 'encontrado') {
      setSituacao('ocioso');
      aoEncontrar(resposta.endereco);
    } else {
      setSituacao(resposta.situacao);
    }
  }

  function aoMudarCep(texto: string) {
    const cep = somenteDigitos(texto);
    if (cep.length !== DIGITOS_CEP) {
      consultado.current = null;
      setSituacao('ocioso');
      return;
    }
    if (consultado.current === cep) {
      return;
    }
    consultado.current = cep;
    setSituacao('consultando');
    chamarAutenticado((token) => consultarCepPainel(token, cep)).then(
      (resposta) => receber(cep, resposta),
      () => receber(cep, { situacao: 'indisponivel' }),
    );
  }

  /** O endereço voltou ao salvo: a resposta que ainda chegar não preenche nada. */
  function descartar() {
    consultado.current = null;
    setSituacao('ocioso');
  }

  return { situacao, aoMudarCep, descartar };
}
