'use client';

import { Botao } from '@/componentes/base/botao';
import { Girador } from '@/componentes/base/girador';
import { QuadroAviso } from '@/componentes/base/quadro-aviso';
import type { MetricasPlataforma } from '@/contratos';
import { useRecursoDaSessao } from '@/ganchos/use-recurso-da-sessao';
import { obterMetricasPlataforma } from '@/servicos/metricas.servico';
import { formatarCentavos } from '@/utilitarios/dinheiro';

interface Cartao {
  readonly rotulo: string;
  readonly valor: string;
  readonly explicacao?: string;
}

/** Os cartões na ordem da tela; todo número vem da rota (RF34, E6-10 (a)). */
function cartoesDe({ lojas, receitaMensalRecorrente, totalPedidos }: MetricasPlataforma): readonly Cartao[] {
  return [
    { rotulo: 'Lojas', valor: String(lojas.total) },
    { rotulo: 'Em teste', valor: String(lojas.teste) },
    { rotulo: 'Ativas', valor: String(lojas.ativa) },
    { rotulo: 'Inadimplentes', valor: String(lojas.inadimplente) },
    { rotulo: 'Bloqueadas', valor: String(lojas.bloqueada) },
    {
      rotulo: 'Receita mensal recorrente',
      valor: formatarCentavos(receitaMensalRecorrente),
      explicacao: 'Soma das mensalidades das lojas ativas.',
    },
    {
      rotulo: 'Pedidos na plataforma',
      valor: String(totalPedidos),
      explicacao: 'Todos os pedidos já feitos, em qualquer status.',
    },
  ];
}

/** Números da plataforma no início do `/admin` (RF34), com carregando e "Tentar de novo". */
export function MetricasDaPlataforma() {
  const { estado, tentarDeNovo } = useRecursoDaSessao(obterMetricasPlataforma);

  if (estado.situacao === 'carregando') {
    return (
      <p role="status" className="flex items-center gap-3 text-texto-suave">
        <Girador className="size-5" />
        Carregando as métricas…
      </p>
    );
  }
  if (estado.situacao === 'falhou') {
    return (
      <QuadroAviso titulo="Não foi possível abrir as métricas" texto={estado.mensagem}>
        <Botao variante="secundario" onClick={tentarDeNovo} className="self-start">
          Tentar de novo
        </Botao>
      </QuadroAviso>
    );
  }
  return (
    <ul aria-label="Métricas da plataforma" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cartoesDe(estado.valor).map(({ rotulo, valor, explicacao }) => (
        <li key={rotulo} className="flex flex-col gap-1 rounded-2xl border border-borda bg-superficie p-5">
          <span className="text-sm font-semibold text-texto-suave">{rotulo}</span>
          <span className="font-titulo text-3xl font-bold tracking-tight tabular-nums">{valor}</span>
          {explicacao ? <span className="text-sm text-texto-suave">{explicacao}</span> : null}
        </li>
      ))}
    </ul>
  );
}
