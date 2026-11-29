'use client';

import { useState } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { Girador } from '@/componentes/base/girador';
import {
  type AssinaturaLoja,
  type ListaPlanosDisponiveis,
  ROTULOS_SITUACAO_ASSINATURA,
  ROTULOS_SITUACAO_LOJA,
} from '@/contratos';
import { recarregarNoCodigo, useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { useReleituraLimitada } from '@/ganchos/use-releitura-limitada';
import { iniciarAssinatura, listarPlanosAssinatura, obterAssinatura } from '@/servicos/assinatura.servico';
import { dataNaLoja } from '@/utilitarios/data-hora-loja';
import { formatarCentavos } from '@/utilitarios/dinheiro';

import { TelaDoPainel } from '../tela-do-painel';

type DadosAssinatura = readonly [AssinaturaLoja, ListaPlanosDisponiveis];

/** As duas leituras da tela, juntas: a falha de uma é a falha da tela. */
function buscarDados(tokenAcesso: string): Promise<DadosAssinatura> {
  return Promise.all([obterAssinatura(tokenAcesso), listarPlanosAssinatura(tokenAcesso)]);
}

/** Teste grátis só aparece com a loja em teste: depois dele a data já não diz nada à lojista. */
function textoTeste({ situacaoLoja, fimTeste }: AssinaturaLoja): string | null {
  return situacaoLoja === 'teste' ? `Teste grátis até ${dataNaLoja(fimTeste)}` : null;
}

function CartaoSituacao({ assinatura }: { readonly assinatura: AssinaturaLoja }) {
  const { plano, proximaCobrancaEm } = assinatura;
  const teste = textoTeste(assinatura);
  const dados: (readonly [string, string])[] = [['Cobrança', ROTULOS_SITUACAO_ASSINATURA[assinatura.situacao]]];
  if (plano) dados.push(['Plano', `${plano.nome}, ${formatarCentavos(plano.valorMensal)} por mês`]);
  if (proximaCobrancaEm) dados.push(['Próxima cobrança', dataNaLoja(proximaCobrancaEm)]);
  return (
    <section
      aria-labelledby="titulo-situacao"
      className="flex flex-col gap-5 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="titulo-situacao" className="font-titulo text-2xl font-bold tracking-tight md:text-3xl">
          Sua assinatura
        </h2>
        <p className="rounded-full border border-texto px-3 py-1 text-sm font-bold">
          <span className="sr-only">Situação da loja: </span>
          {ROTULOS_SITUACAO_LOJA[assinatura.situacaoLoja]}
        </p>
      </div>
      {teste && <p className="text-lg font-semibold">{teste}</p>}
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {dados.map(([rotulo, valor]) => (
          <div key={rotulo} className="flex min-w-0 flex-col">
            <dt className="text-sm text-texto-suave">{rotulo}</dt>
            <dd className="font-semibold break-words">{valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** A volta do Mercado Pago relê a assinatura a cada 5 s, por 1 minuto (suposição da F43). */
const INTERVALO_RELEITURA_MS = 5_000;
const TENTATIVAS_RELEITURA = 12;

/** Só `autorizada` não oferece assinar: não há troca de plano nem cancelamento pelo painel (E6-6 (a)). */
function podeAssinar({ situacao }: AssinaturaLoja): boolean {
  return situacao !== 'autorizada';
}

/** Quando a primeira mensalidade é cobrada (suposição da F43); a data só escolhe o texto. */
function textoPrimeiraMensalidade({ fimTeste }: AssinaturaLoja): string {
  return Date.now() < Date.parse(fimTeste)
    ? `A primeira mensalidade será cobrada em ${dataNaLoja(fimTeste)} (fim do teste grátis); as seguintes, todo mês.`
    : 'A primeira mensalidade é cobrada ao autorizar; as seguintes, todo mês.';
}

function substituiAnterior({ situacao }: AssinaturaLoja): boolean {
  return situacao === 'aguardando_autorizacao' || situacao === 'pausada';
}

interface PropriedadesPlanos {
  readonly assinatura: AssinaturaLoja;
  readonly planos: ListaPlanosDisponiveis['planos'];
  readonly acoes: AcoesRecurso<DadosAssinatura>;
}

function PlanosDisponiveis({ assinatura, planos, acoes: { recarregar } }: PropriedadesPlanos) {
  const [escolhido, setEscolhido] = useState<string | null>(null);
  // Plano que já não existe ou assinatura que já está autorizada: a tela lê tudo de novo.
  const { ocupado, aviso, executar } = useAcaoPorVez((erro) => {
    recarregarNoCodigo('PLANO_NAO_ENCONTRADO', recarregar)(erro);
    recarregarNoCodigo('ASSINATURA_JA_AUTORIZADA', recarregar)(erro);
  });
  const assinar = podeAssinar(assinatura);

  function assinarPlano(planoId: string) {
    setEscolhido(planoId);
    void executar(
      (token) => iniciarAssinatura(token, planoId),
      ({ urlPagamento }) => {
        window.location.assign(urlPagamento);
        return 'Abrindo o Mercado Pago…';
      },
    );
  }

  return (
    <section aria-labelledby="titulo-planos" className="flex flex-col gap-4">
      <h2 id="titulo-planos" className="font-titulo text-xl font-bold tracking-tight md:text-2xl">
        Planos disponíveis
      </h2>
      {assinar && (
        <div className="flex max-w-prose flex-col gap-1 text-texto-suave">
          <p>{textoPrimeiraMensalidade(assinatura)}</p>
          {substituiAnterior(assinatura) && <p>Assinar de novo substitui a assinatura anterior no Mercado Pago.</p>}
        </div>
      )}
      <AvisoErro mensagem={aviso.erro} />
      {planos.length === 0 ? (
        <p className="text-texto-suave">Nenhum plano disponível no momento.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {planos.map((plano) => (
            <li key={plano.id} className="flex flex-col gap-1 rounded-2xl border border-borda bg-superficie p-4 md:p-6">
              <p className="font-titulo text-lg font-bold break-words">{plano.nome}</p>
              <p className="text-texto-suave">{formatarCentavos(plano.valorMensal)} por mês</p>
              {assinar && (
                <Botao
                  aria-label={ocupado && escolhido === plano.id ? undefined : `Assinar ${plano.nome}`}
                  disabled={ocupado}
                  textoCarregando={ocupado && escolhido === plano.id ? 'Assinando…' : undefined}
                  onClick={() => assinarPlano(plano.id)}
                  className="mt-3 self-start"
                >
                  Assinar
                </Botao>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Na volta do Mercado Pago a assinatura ainda pode estar `aguardando_autorizacao`: a página relê até confirmar. */
function AvisoConfirmando({ assinatura, recarregar }: { readonly assinatura: AssinaturaLoja; readonly recarregar: () => void }) {
  const confirmando = useReleituraLimitada(
    assinatura.situacao === 'aguardando_autorizacao',
    recarregar,
    INTERVALO_RELEITURA_MS,
    TENTATIVAS_RELEITURA,
  );
  if (!confirmando) {
    return null;
  }
  return (
    <p role="status" className="flex items-center gap-3 text-texto-suave">
      <Girador className="size-5" />
      Estamos confirmando sua assinatura com o Mercado Pago.
    </p>
  );
}

/** `/painel/assinatura`: situação da loja e da assinatura e planos disponíveis, e assinar um plano (RF15, RF32). */
export function TelaAssinatura() {
  return (
    <TelaDoPainel
      titulo="Assinatura"
      descricao="A situação da mensalidade da sua loja e os planos que você pode assinar."
      buscar={buscarDados}
      textoCarregando="Carregando a assinatura…"
      tituloFalha="Não foi possível abrir a assinatura"
    >
      {([assinatura, planos], acoes) => (
        <>
          <AvisoConfirmando assinatura={assinatura} recarregar={acoes.recarregar} />
          <CartaoSituacao assinatura={assinatura} />
          <PlanosDisponiveis assinatura={assinatura} planos={planos.planos} acoes={acoes} />
        </>
      )}
    </TelaDoPainel>
  );
}
