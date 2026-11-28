'use client';

import { useEffect, useState } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { Girador } from '@/componentes/base/girador';
import { type FaturamentoMes, type MesFaturamento, mesFaturamentoSchema } from '@/contratos';
import { obterFaturamentoMes } from '@/servicos/faturamento.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { rotuloDoDia } from '@/utilitarios/faturamento';

type Estado =
  | { readonly situacao: 'carregando' }
  | { readonly situacao: 'falhou'; readonly mensagem: string }
  | { readonly situacao: 'pronto'; readonly valor: FaturamentoMes };

function TotalDoMes({ totalMes }: Pick<FaturamentoMes, 'totalMes'>) {
  const numeros = [
    ['Faturamento', formatarCentavos(totalMes.faturamento)],
    ['Taxas de entrega', formatarCentavos(totalMes.taxasEntrega)],
    ['Pedidos', String(totalMes.quantidadePedidos)],
    ['Ticket médio', formatarCentavos(totalMes.ticketMedio)],
  ];
  return (
    <div className="flex flex-col gap-3">
      <dl
        role="group"
        aria-label="Total do mês"
        className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-2xl border border-borda bg-superficie p-5 md:grid-cols-4 md:p-6"
      >
        {numeros.map(([rotulo, valor]) => (
          <div key={rotulo} className="flex flex-col gap-1">
            <dt className="text-sm font-semibold text-texto-suave">{rotulo}</dt>
            <dd className="font-titulo text-2xl font-bold tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="max-w-prose text-sm text-texto-suave">
        As taxas de entrega estão incluídas no faturamento. Só pedidos concluídos, pela data de conclusão.
        Recusados e cancelados não entram.
      </p>
    </div>
  );
}

const CELULA = 'px-4 py-3 text-right tabular-nums';

function TabelaDias({ dias }: Pick<FaturamentoMes, 'dias'>) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-borda bg-superficie">
      <table aria-label="Faturamento por dia" className="w-full min-w-96 border-collapse text-base">
        <thead>
          <tr className="border-b border-borda text-sm text-texto-suave">
            <th scope="col" className="px-4 py-3 text-left font-semibold">
              Dia
            </th>
            <th scope="col" className={`${CELULA} font-semibold`}>
              Faturamento
            </th>
            <th scope="col" className={`${CELULA} font-semibold`}>
              Pedidos
            </th>
            <th scope="col" className={`${CELULA} font-semibold`}>
              Ticket médio
            </th>
          </tr>
        </thead>
        <tbody>
          {dias.map((dia) => (
            <tr key={dia.dia} className="border-b border-borda/60 last:border-b-0">
              <th scope="row" className="px-4 py-3 text-left font-semibold tabular-nums">
                {rotuloDoDia(dia.dia)}
              </th>
              <td className={CELULA}>{formatarCentavos(dia.faturamento)}</td>
              <td className={CELULA}>{dia.quantidadePedidos}</td>
              <td className={CELULA}>{formatarCentavos(dia.ticketMedio)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Resultado({ estado, tentarDeNovo }: { readonly estado: Estado; readonly tentarDeNovo: () => void }) {
  if (estado.situacao === 'carregando') {
    return (
      <p role="status" className="flex items-center gap-3 text-texto-suave">
        <Girador className="size-5" />
        Carregando o faturamento…
      </p>
    );
  }
  if (estado.situacao === 'falhou') {
    return (
      <div className="flex flex-col items-start gap-3">
        <AvisoErro mensagem={estado.mensagem} />
        <Botao variante="secundario" onClick={tentarDeNovo}>
          Tentar de novo
        </Botao>
      </div>
    );
  }
  return (
    <>
      <TotalDoMes totalMes={estado.valor.totalMes} />
      <TabelaDias dias={estado.valor.dias} />
    </>
  );
}

/**
 * Faturamento do mês (RF13): mostra os números da rota, sem somar pedidos. Abre sem `mes` e usa o
 * mês devolvido; trocar o mês no campo consulta a rota com ele.
 */
export function FaturamentoDoMes() {
  const { chamarAutenticado } = useSessao();
  const [consulta, setConsulta] = useState<{ readonly mes?: MesFaturamento }>({});
  const [estado, setEstado] = useState<Estado>({ situacao: 'carregando' });
  const [campo, setCampo] = useState('');
  const [erroCampo, setErroCampo] = useState<string>();

  useEffect(() => {
    let atual = true;
    chamarAutenticado((token) => obterFaturamentoMes(token, consulta.mes)).then(
      (valor) => {
        if (!atual) return;
        setEstado({ situacao: 'pronto', valor });
        setCampo(valor.mes);
      },
      (erro: unknown) => atual && setEstado({ situacao: 'falhou', mensagem: mensagemDoErro(erro) }),
    );
    return () => {
      atual = false;
    };
  }, [chamarAutenticado, consulta]);

  function trocarMes(texto: string) {
    setCampo(texto);
    const analise = mesFaturamentoSchema.safeParse(texto);
    setErroCampo(analise.success ? undefined : analise.error.issues[0].message);
    if (analise.success) {
      setEstado({ situacao: 'carregando' });
      setConsulta({ mes: analise.data });
    }
  }

  return (
    <section aria-labelledby="titulo-faturamento" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="titulo-faturamento" className="font-titulo text-2xl font-bold tracking-tight">
          Faturamento
        </h2>
        <CampoTexto
          rotulo="Mês"
          nome="mes"
          type="month"
          value={campo}
          erro={erroCampo}
          onChange={(evento) => trocarMes(evento.target.value)}
          className="w-52"
        />
      </div>
      <Resultado
        estado={estado}
        tentarDeNovo={() => {
          setEstado({ situacao: 'carregando' });
          setConsulta((anterior) => ({ ...anterior }));
        }}
      />
    </section>
  );
}
