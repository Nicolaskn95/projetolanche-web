'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { concluirConexaoProvedorPixEntradaSchema } from '@/contratos';
import { Girador } from '@/componentes/base/girador';
import { LinkBotao } from '@/componentes/base/link-botao';
import { QuadroAviso } from '@/componentes/base/quadro-aviso';
import { guardarAvisoConexao } from '@/pagamentos/aviso-conexao';
import { concluirConexaoProvedorPix } from '@/servicos/pagamentos.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';

const CAMINHO_PAGAMENTOS = '/painel/pagamentos';

interface PropriedadesTelaRetornoConexao {
  /** Parâmetro `code` da URL de retorno. */
  readonly codigo?: string;
  /** Parâmetro `state` da URL de retorno. */
  readonly estado?: string;
  /** Parâmetro `error`: o lojista negou a autorização. */
  readonly erro?: string;
}

type Andamento = { readonly situacao: 'concluindo' } | { readonly situacao: 'falhou'; readonly mensagem: string };

/** A entrada da conclusão, ou `null` quando a URL não traz `code` e `state` válidos ou traz `error`. */
function entradaDoRetorno({ codigo, estado, erro }: PropriedadesTelaRetornoConexao) {
  const lida = concluirConexaoProvedorPixEntradaSchema.safeParse({ codigo, estado });
  return erro === undefined && lida.success ? lida.data : null;
}

/**
 * Retorno do OAuth do provedor PIX (RF29). Conclui a conexão uma única vez (o estado é de uso único,
 * então o efeito não pode repetir a chamada) e volta para Pagamentos. O código e o estado só passam
 * pela chamada: nunca vão para o armazenamento do navegador nem para log (RNF08).
 */
export function TelaRetornoConexao(propriedades: PropriedadesTelaRetornoConexao) {
  const roteador = useRouter();
  const { chamarAutenticado } = useSessao();
  const entrada = entradaDoRetorno(propriedades);
  const iniciou = useRef(false);
  const [andamento, setAndamento] = useState<Andamento>({ situacao: 'concluindo' });

  useEffect(() => {
    if (entrada === null || iniciou.current) {
      return;
    }
    iniciou.current = true;
    chamarAutenticado((token) => concluirConexaoProvedorPix(token, entrada)).then(
      (conexao) => {
        // Concluída, a conexão sempre traz o provedor (`provedor` só é nulo em `desconectado`).
        guardarAvisoConexao(conexao.provedor!);
        roteador.replace(CAMINHO_PAGAMENTOS);
      },
      (erro: unknown) => setAndamento({ situacao: 'falhou', mensagem: mensagemDoErro(erro) }),
    );
  }, [entrada, chamarAutenticado, roteador]);

  if (entrada === null) {
    return (
      <QuadroAviso
        titulo="A conexão não foi concluída."
        texto="A conexão do PIX não foi autorizada. Volte para Pagamentos e conecte de novo quando quiser."
      >
        <LinkBotao href={CAMINHO_PAGAMENTOS} variante="secundario" className="self-start">
          Voltar para Pagamentos
        </LinkBotao>
      </QuadroAviso>
    );
  }
  if (andamento.situacao === 'falhou') {
    return (
      <QuadroAviso titulo="Não foi possível conectar o PIX" texto={andamento.mensagem}>
        <LinkBotao href={CAMINHO_PAGAMENTOS} variante="secundario" className="self-start">
          Tentar de novo
        </LinkBotao>
      </QuadroAviso>
    );
  }
  return (
    <p role="status" className="flex items-center gap-3 text-texto-suave">
      <Girador className="size-5" />
      Concluindo a conexão do PIX…
    </p>
  );
}
