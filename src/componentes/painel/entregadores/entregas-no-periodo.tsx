'use client';

import { useEffect, useId, useRef, useState } from 'react';

import {
  type ContagemEntregasPeriodo,
  type ContarEntregasPorEntregadorEntrada,
  contarEntregasPorEntregadorEntradaSchema,
} from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { Girador } from '@/componentes/base/girador';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { contarEntregasPorEntregador } from '@/servicos/entregadores.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { dataDeHoje } from '@/utilitarios/data-de-hoje';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';
import { juntarClasses } from '@/utilitarios/juntar-classes';

const CAMPOS = ['dataInicio', 'dataFim'] as const;

type EstadoContagem =
  | { readonly situacao: 'carregando' }
  | { readonly situacao: 'falhou'; readonly mensagem: string }
  | { readonly situacao: 'pronto'; readonly contagem: ContagemEntregasPeriodo };

function rotuloDeEntregas(quantidade: number): string {
  return quantidade === 1 ? '1 entrega' : `${quantidade} entregas`;
}

function ListaContagem({ contagem }: { readonly contagem: ContagemEntregasPeriodo }) {
  if (contagem.entregadores.length === 0) {
    return <p className="text-texto-suave">Nenhum entregador cadastrado para contar.</p>;
  }
  return (
    <ul aria-label="Entregas no período" className="flex flex-col gap-2">
      {contagem.entregadores.map(({ entregadorId, nome, ativo, entregasConcluidas }) => (
        <li
          key={entregadorId}
          className="flex items-baseline justify-between gap-4 rounded-xl border border-borda px-4 py-3"
        >
          <span className={juntarClasses('min-w-0 font-semibold break-words', !ativo && 'text-texto-suave')}>
            {nome}
          </span>
          <span className="shrink-0 font-titulo text-xl font-bold tabular-nums">
            {rotuloDeEntregas(entregasConcluidas)}
          </span>
        </li>
      ))}
    </ul>
  );
}

interface PropriedadesEntregasNoPeriodo {
  /** O relógio da tela: injetável para os testes fixarem "hoje". */
  readonly agora: () => Date;
  /** Muda quando um entregador é criado ou editado, para a contagem ser lida de novo. */
  readonly versao: object;
}

/**
 * Quantas entregas cada motoboy concluiu no período (RF28, E4-4 a e E4-5 a). Começa em hoje, no fuso da loja.
 * Quem conta é a API; aqui só se escolhe o período e se mostra `entregasConcluidas`.
 */
export function EntregasNoPeriodo({ agora, versao }: PropriedadesEntregasNoPeriodo) {
  const idTitulo = useId();
  const { chamarAutenticado } = useSessao();
  const [hoje] = useState(() => dataDeHoje(agora()));
  const periodo = useRef<ContarEntregasPorEntregadorEntrada>({
    dataInicio: hoje,
    dataFim: hoje,
  });
  const [estado, setEstado] = useState<EstadoContagem>({
    situacao: 'carregando',
  });
  const [tentativa, setTentativa] = useState({});

  // Abre a tela, muda a `versao` ou tenta de novo: lê o período já aplicado. Como em `useRecursoDaSessao`,
  // a resposta que chega depois de sair da tela não muda nada, porque o componente já não existe.
  useEffect(() => {
    chamarAutenticado((token) => contarEntregasPorEntregador(token, periodo.current)).then(
      (contagem) => setEstado({ situacao: 'pronto', contagem }),
      (erro: unknown) => setEstado({ situacao: 'falhou', mensagem: mensagemDoErro(erro) }),
    );
  }, [chamarAutenticado, versao, tentativa]);

  const { erros, enviando, aoEnviar } = useEnvioFormulario<ContarEntregasPorEntregadorEntrada, ContagemEntregasPeriodo>(
    {
      esquema: contarEntregasPorEntregadorEntradaSchema,
      campos: CAMPOS,
      enviar: (entrada) => chamarAutenticado((token) => contarEntregasPorEntregador(token, entrada)),
      aoConcluir: (contagem) => {
        periodo.current = {
          dataInicio: contagem.dataInicio,
          dataFim: contagem.dataFim,
        };
        setEstado({ situacao: 'pronto', contagem });
      },
      continuaNaTela: true,
    },
  );

  function tentarDeNovo() {
    setEstado({ situacao: 'carregando' });
    setTentativa({});
  }

  return (
    <section
      aria-labelledby={idTitulo}
      className="flex flex-col gap-5 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id={idTitulo} className="font-titulo text-xl font-bold tracking-tight md:text-2xl">
          Entregas no período
        </h2>
        <p className="max-w-prose text-base leading-relaxed text-texto-suave">
          Conta os pedidos concluídos de cada entregador, pelo dia em que foram concluídos.
        </p>
      </div>

      <form
        noValidate
        aria-label="Período das entregas"
        onSubmit={(evento) => void aoEnviar(evento)}
        className="flex flex-col gap-4"
      >
        <AvisoErro mensagem={erros.geral} />
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoTexto
            rotulo="Data inicial"
            nome="dataInicio"
            type="date"
            required
            defaultValue={hoje}
            erro={erros.campos.dataInicio}
          />
          <CampoTexto
            rotulo="Data final"
            nome="dataFim"
            type="date"
            required
            defaultValue={hoje}
            erro={erros.campos.dataFim}
          />
        </div>
        <Botao
          type="submit"
          variante="secundario"
          textoCarregando={enviando ? 'Consultando…' : undefined}
          className="min-h-12 self-start"
        >
          Ver entregas
        </Botao>
      </form>

      {estado.situacao === 'carregando' && (
        <p role="status" className="flex items-center gap-3 text-texto-suave">
          <Girador className="size-5" />
          Contando as entregas…
        </p>
      )}
      {estado.situacao === 'falhou' && (
        <div className="flex flex-col items-start gap-3">
          <AvisoErro mensagem={estado.mensagem} />
          <Botao variante="secundario" onClick={tentarDeNovo}>
            Tentar de novo
          </Botao>
        </div>
      )}
      {estado.situacao === 'pronto' && <ListaContagem contagem={estado.contagem} />}
    </section>
  );
}
