'use client';

import { type RefObject, useState } from 'react';

import type { TextosZona } from '@/utilitarios/zonas-entrega';

import { type SituacaoCep, useConsultaCepLoja } from './use-consulta-cep-loja';

const AVISO_SEM_BAIRRO = 'Este CEP vale para a cidade toda e não traz o bairro. Digite o bairro.';

const AVISOS: Readonly<Record<SituacaoCep, string>> = {
  ocioso: '',
  consultando: 'Consultando o CEP…',
  nao_encontrado: 'CEP não encontrado. Confira o número ou digite a cidade e o bairro.',
  indisponivel: 'Não foi possível consultar o CEP agora. Digite a cidade e o bairro.',
};

const SEM_CONSULTA: ReadonlySet<SituacaoCep> = new Set(['nao_encontrado', 'indisponivel']);

/**
 * A cidade e o bairro de uma zona de entrega, vindos do CEP (R6-13). Só se digita o que a consulta não traz: o
 * bairro, no CEP da cidade toda; os dois, com o CEP desconhecido ou o serviço fora do ar.
 */
export function useLugarDaZona(inicial: TextosZona, formulario: RefObject<HTMLFormElement | null>) {
  const daZona = { cidade: inicial.cidade, bairro: inicial.bairro };
  const [cep, setCep] = useState('');
  const [lugar, setLugar] = useState(daZona);
  const [semBairro, setSemBairro] = useState(false);
  const consulta = useConsultaCepLoja(({ cidade, bairro }) => {
    setLugar({ cidade, bairro: bairro === null ? '' : bairro });
    setSemBairro(bairro === null);
    (formulario.current!.elements.namedItem(bairro === null ? 'bairro' : 'taxa') as HTMLElement).focus();
  });
  const digitaCidade = SEM_CONSULTA.has(consulta.situacao);
  return {
    cep,
    ...lugar,
    digitaCidade,
    digitaBairro: digitaCidade || semBairro,
    aviso: semBairro ? AVISO_SEM_BAIRRO : AVISOS[consulta.situacao],
    /** Outro CEP é outro bairro: o que veio do anterior sai; na edição, volta o da zona. */
    mudarCep(texto: string) {
      setCep(texto);
      setLugar(daZona);
      setSemBairro(false);
      consulta.aoMudarCep(texto);
    },
    digitar: (campo: 'cidade' | 'bairro', texto: string) => setLugar((atual) => ({ ...atual, [campo]: texto })),
  };
}
