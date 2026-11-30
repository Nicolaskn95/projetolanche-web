'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Botao } from '@/componentes/base/botao';
import { useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import { temCodigo } from '@/servicos/api/erro-api';
import { excluirDadosCliente } from '@/servicos/clientes.servico';

import { BotaoLinha } from '../cardapio/botao-linha';
import { guardarAvisoClientes } from './aviso-clientes';

const CAMINHO_LISTA = '/painel/clientes';

interface PropriedadesExclusao {
  readonly clienteId: string;
  readonly nome: string;
}

/**
 * Excluir os dados do cliente (RNF09; E7-1 a E7-3): o botão, a confirmação e o resultado. Fica fora da
 * `AreaAlteravel`, porque o painel somente leitura pode excluir (E7-3 (a)). Nome e WhatsApp só aparecem na
 * tela; nada vai a log nem ao armazenamento.
 */
export function ExclusaoDadosCliente({ clienteId, nome }: PropriedadesExclusao) {
  const roteador = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [excluido, setExcluido] = useState(false);
  const { ocupado, aviso, executar } = useAcaoPorVez();

  function voltarParaLista(texto: string) {
    guardarAvisoClientes(texto);
    roteador.push(CAMINHO_LISTA);
  }

  /** O cliente já não existe: a lista abre com a mensagem do servidor. */
  function levarNaoEncontrado(erro: unknown) {
    if (!temCodigo(erro, 'CLIENTE_NAO_ENCONTRADO')) {
      return false;
    }
    voltarParaLista(erro.mensagem);
    return true;
  }

  function excluir() {
    return executar(
      (token) => excluirDadosCliente(token, clienteId),
      () => {
        // Travado até a tela trocar: um segundo toque não chama a rota de novo (RNF10).
        setExcluido(true);
        voltarParaLista('Dados do cliente excluídos.');
        return 'Dados do cliente excluídos.';
      },
      levarNaoEncontrado,
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {confirmando ? (
        <div role="group" aria-label="Excluir dados do cliente" className="flex max-w-prose flex-col gap-3 rounded-xl border border-erro/40 bg-erro-fundo p-4">
          <p className="text-base leading-relaxed font-semibold text-erro">
            {`Os dados de ${nome} serão apagados: nome, WhatsApp, endereços e as observações dos pedidos. Os pedidos continuam no faturamento, sem identificar o cliente. Não dá para desfazer.`}
          </p>
          <div className="flex flex-wrap gap-2">
            <BotaoLinha travado={ocupado || excluido} variante="perigo" onClick={() => void excluir()}>
              Excluir dados
            </BotaoLinha>
            <BotaoLinha travado={false} autoFocus onClick={() => setConfirmando(false)}>
              Voltar
            </BotaoLinha>
          </div>
        </div>
      ) : (
        <Botao variante="secundario" className="self-start" onClick={() => setConfirmando(true)}>
          Excluir dados do cliente
        </Botao>
      )}
      {aviso.erro !== undefined && (
        <p role="alert" className="max-w-prose text-sm font-semibold text-erro">
          {aviso.erro}
        </p>
      )}
    </div>
  );
}
