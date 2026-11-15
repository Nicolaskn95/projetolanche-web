'use client';

import { useEffect, useState } from 'react';

import type { LojaPainel } from '@/contratos';
import { obterLoja } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';

export type EstadoLojaDaSessao =
  | { readonly situacao: 'carregando' }
  | { readonly situacao: 'falhou'; readonly mensagem: string }
  | { readonly situacao: 'pronta'; readonly loja: LojaPainel };

const CARREGANDO: EstadoLojaDaSessao = { situacao: 'carregando' };

/**
 * Busca a loja da sessão ao abrir a tela. `tentarDeNovo` busca outra vez depois de uma falha;
 * `trocarLoja` guarda a loja devolvida por um salvamento, para a tela mostrar o que mudou.
 */
export function useLojaDaSessao() {
  const { chamarAutenticado } = useSessao();
  const [estado, setEstado] = useState<EstadoLojaDaSessao>(CARREGANDO);
  // Um objeto novo a cada tentativa faz o efeito buscar a loja de novo.
  const [tentativa, setTentativa] = useState({});

  // Só há uma busca por vez: "Tentar de novo" só aparece depois que a anterior falhou. Resposta
  // que chega depois de sair da tela não muda nada, porque o componente já não existe.
  useEffect(() => {
    chamarAutenticado(obterLoja).then(
      (loja) => setEstado({ situacao: 'pronta', loja }),
      (erro: unknown) => setEstado({ situacao: 'falhou', mensagem: mensagemDoErro(erro) }),
    );
  }, [chamarAutenticado, tentativa]);

  function tentarDeNovo() {
    setEstado(CARREGANDO);
    setTentativa({});
  }

  function trocarLoja(loja: LojaPainel) {
    setEstado({ situacao: 'pronta', loja });
  }

  return { estado, tentarDeNovo, trocarLoja };
}
