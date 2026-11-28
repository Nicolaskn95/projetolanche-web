'use client';

import {
  type AssinaturaLoja,
  type ListaPlanosDisponiveis,
  ROTULOS_SITUACAO_ASSINATURA,
  ROTULOS_SITUACAO_LOJA,
} from '@/contratos';
import { listarPlanosAssinatura, obterAssinatura } from '@/servicos/assinatura.servico';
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

function PlanosDisponiveis({ planos }: ListaPlanosDisponiveis) {
  return (
    <section aria-labelledby="titulo-planos" className="flex flex-col gap-4">
      <h2 id="titulo-planos" className="font-titulo text-xl font-bold tracking-tight md:text-2xl">
        Planos disponíveis
      </h2>
      {planos.length === 0 ? (
        <p className="text-texto-suave">Nenhum plano disponível no momento.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {planos.map((plano) => (
            <li key={plano.id} className="flex flex-col gap-1 rounded-2xl border border-borda bg-superficie p-4 md:p-6">
              <p className="font-titulo text-lg font-bold break-words">{plano.nome}</p>
              <p className="text-texto-suave">{formatarCentavos(plano.valorMensal)} por mês</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** `/painel/assinatura`: situação da loja e da assinatura e planos disponíveis, só leitura (RF15, RF32). */
export function TelaAssinatura() {
  return (
    <TelaDoPainel
      titulo="Assinatura"
      descricao="A situação da mensalidade da sua loja e os planos que você pode assinar."
      buscar={buscarDados}
      textoCarregando="Carregando a assinatura…"
      tituloFalha="Não foi possível abrir a assinatura"
    >
      {([assinatura, planos]) => (
        <>
          <CartaoSituacao assinatura={assinatura} />
          <PlanosDisponiveis {...planos} />
        </>
      )}
    </TelaDoPainel>
  );
}
