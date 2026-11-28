'use client';

import type { ReactNode } from 'react';

import { type LojaAdmin, ROTULOS_SITUACAO_ASSINATURA, ROTULOS_SITUACAO_LOJA } from '@/contratos';
import { listarLojasAdmin } from '@/servicos/lojas-admin.servico';
import { dataNaLoja } from '@/utilitarios/data-hora-loja';
import { formatarCentavos } from '@/utilitarios/dinheiro';

import { criarTelaListaPaginada } from '../../painel/lista-paginada';

const TITULO_LISTA = 'Lojas da plataforma';
const SEM_VALOR = '—';

function Dado({ rotulo, children }: { readonly rotulo: string; readonly children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-sm text-texto-suave">{rotulo}</dt>
      <dd className="font-semibold break-words">{children}</dd>
    </div>
  );
}

function DadosDaAssinatura({ assinatura }: { readonly assinatura: LojaAdmin['assinatura'] }) {
  const { plano, fimTeste, proximaCobrancaEm } = assinatura;
  return (
    <>
      <Dado rotulo="Assinatura">{ROTULOS_SITUACAO_ASSINATURA[assinatura.situacao]}</Dado>
      <Dado rotulo="Plano">
        {plano === null ? 'Sem plano' : `${plano.nome}, ${formatarCentavos(plano.valorMensal)} por mês`}
      </Dado>
      <Dado rotulo="Fim do teste">{dataNaLoja(fimTeste)}</Dado>
      <Dado rotulo="Próxima cobrança">{proximaCobrancaEm === null ? SEM_VALOR : dataNaLoja(proximaCobrancaEm)}</Dado>
    </>
  );
}

function CartaoLoja({ loja }: { readonly loja: LojaAdmin }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-borda bg-superficie p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="flex min-w-0 flex-col">
          <h2 className="font-titulo text-lg font-bold break-words">{loja.nome}</h2>
          <a
            href={`/${loja.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-fit break-all text-texto-suave underline underline-offset-4 hover:text-texto focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto"
          >
            /{loja.slug}
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
        </div>
        <p className="rounded-full border border-texto px-3 py-1 text-sm font-bold">
          <span className="sr-only">Situação da loja: </span>
          {ROTULOS_SITUACAO_LOJA[loja.situacao]}
        </p>
      </div>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        <Dado rotulo="Lojista">
          {loja.lojista.nome}
          <span className="block font-normal break-all text-texto-suave">{loja.lojista.email}</span>
        </Dado>
        <Dado rotulo="Criada em">{dataNaLoja(loja.criadoEm)}</Dado>
        <DadosDaAssinatura assinatura={loja.assinatura} />
      </dl>
    </div>
  );
}

const TEXTOS_TELA = {
  titulo: 'Lojas',
  descricao: 'As contas de lojistas da plataforma, da mais recente para a mais antiga, com a situação da assinatura.',
  textoCarregando: 'Carregando as lojas…',
  tituloFalha: 'Não foi possível abrir as lojas',
} as const;

/** Lojas da plataforma (RF14, RF15): dados da conta e situação da loja e da assinatura. */
export const TelaLojas = criarTelaListaPaginada({
  ...TEXTOS_TELA,
  rotulo: TITULO_LISTA,
  vazio: { titulo: 'Nenhuma loja cadastrada.', texto: 'As lojas aparecem aqui quando o lojista se cadastra.' },
  espacamento: 'gap-3',
  campo: 'lojas',
  buscar: listarLojasAdmin,
  renderizar: (loja) => <CartaoLoja loja={loja} />,
});
