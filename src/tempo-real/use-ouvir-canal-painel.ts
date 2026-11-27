'use client';

import { useEffect, useEffectEvent } from 'react';

import { useSessaoLojista } from '@/componentes/painel/casca-painel';
import { canalPainel } from '@/contratos';
import { useSessao } from '@/sessao/provedor-sessao';

import { abrirCanal, acompanharCanal, type OuvinteEvento } from './conexao-tempo-real';
import { useCanalPainelCompartilhado } from './provedor-tempo-real-painel';

/**
 * Ouve eventos do canal `/painel`: reutiliza a conexão única do `ProvedorTempoRealPainel` quando
 * presente (seção 3.8), ou abre uma conexão própria com o token da sessão quando usada isolada.
 */
export function useOuvirCanalPainel(reler: () => void, criarOuvintes: () => readonly OuvinteEvento[]) {
  const compartilhado = useCanalPainelCompartilhado();
  const assinarCompartilhado = compartilhado?.assinar;
  const { renovar } = useSessao();
  const { tokenAcesso } = useSessaoLojista();

  const aoReler = useEffectEvent(reler);
  const aoCriarOuvintes = useEffectEvent(criarOuvintes);
  const renovarSessao = useEffectEvent(() => void renovar().catch(() => undefined));

  useEffect(() => {
    const ouvintes = aoCriarOuvintes();
    if (assinarCompartilhado !== undefined) {
      return assinarCompartilhado(() => aoReler(), ouvintes);
    }
    const conexao = abrirCanal(canalPainel, () => ({ tokenAcesso }));
    conexao.aoSerDesconectadaPeloServidor(() => renovarSessao());
    acompanharCanal(conexao, () => aoReler(), ouvintes);
    return conexao.desconectar;
  }, [assinarCompartilhado, tokenAcesso]);
}
