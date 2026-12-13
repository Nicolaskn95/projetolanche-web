'use client';

import { useId, useState } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { LinkTexto } from '@/componentes/base/link-texto';
import { type ConfiguracaoEntrega, MODOS_ENTREGA, type ModoEntrega } from '@/contratos';
import { useSessao } from '@/sessao/provedor-sessao';
import { type ErroApi, temCodigo } from '@/servicos/api/erro-api';
import { definirModoEntrega } from '@/servicos/entregas.servico';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';

const ROTULO_DO_MODO: Record<ModoEntrega, string> = { bairro: 'Por bairro', raio: 'Por raio' };
const EXPLICACAO_DO_MODO: Record<ModoEntrega, string> = {
  bairro: 'Cada bairro atendido tem a sua taxa.',
  raio: 'A taxa depende da distância pelas ruas até o cliente.',
};
const GUARDADA: Record<ModoEntrega, string> = {
  bairro: 'A configuração por raio (ponto da loja e faixas) fica guardada.',
  raio: 'A configuração por bairro (os bairros e as taxas) fica guardada.',
};

/** O que falta para ligar o raio, na ordem da tela, com o atalho de cada um. */
type Falta = 'pontoLoja' | 'faixas';

interface PropriedadesSecaoModo {
  readonly modo: ModoEntrega;
  /** Já há faixa guardada: deixa de faltar assim que o lojista a salva na mesma tela. */
  readonly temFaixas: boolean;
  /** A configuração que o servidor devolveu depois de trocar o modo. */
  readonly aoTrocar: (configuracao: ConfiguracaoEntrega) => void;
  /** O raio não pôde ligar: a tela abre as faixas para o lojista completar. */
  readonly aoFaltar: () => void;
}

function faltasDoErro(erro: ErroApi): Falta[] {
  return (['pontoLoja', 'faixas'] as const).filter((falta) => erro.detalhes.some((detalhe) => detalhe.campo === falta));
}

const ATALHO_DA_FALTA: Record<Falta, { readonly href: string; readonly texto: string }> = {
  pontoLoja: { href: '/painel/loja#contato-e-endereco', texto: 'Confirme o ponto da loja no mapa' },
  faixas: { href: '#faixas-entrega', texto: 'Cadastre pelo menos uma faixa' },
};

/** O que o servidor disse que falta para ligar o raio; a faixa deixa de faltar assim que é salva nesta tela. */
function OQueFalta({ faltas, temFaixas }: { readonly faltas: readonly Falta[]; readonly temFaixas: boolean }) {
  if (faltas.length === 0) {
    return null;
  }
  const restantes = faltas.filter((falta) => falta !== 'faixas' || !temFaixas);
  if (restantes.length === 0) {
    return (
      <p role="status" className="rounded-xl border border-borda bg-fundo px-4 py-3 text-base font-semibold">
        Tudo pronto. Escolha “Por raio” de novo para ligar.
      </p>
    );
  }
  return (
    <div role="alert" className="flex flex-col gap-2 rounded-xl border border-alerta/40 bg-alerta-fundo px-4 py-3 text-alerta">
      <p className="font-semibold">Falta pouco para entregar por raio:</p>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {restantes.map((falta) => (
          <li key={falta}>
            <LinkTexto href={ATALHO_DA_FALTA[falta].href}>{ATALHO_DA_FALTA[falta].texto}</LinkTexto>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Escolha entre entrega por bairro e por raio (RF11, p2, p14): mostra o modo ativo e confirma a troca. */
export function SecaoModoEntrega({ modo, temFaixas, aoTrocar, aoFaltar }: PropriedadesSecaoModo) {
  const nome = useId();
  const { chamarAutenticado } = useSessao();
  const [pendente, setPendente] = useState<ModoEntrega | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string>();
  const [faltas, setFaltas] = useState<Falta[]>([]);

  async function trocar(novo: ModoEntrega) {
    setEnviando(true);
    setErro(undefined);
    setFaltas([]);
    try {
      aoTrocar(await chamarAutenticado((token) => definirModoEntrega(token, novo)));
    } catch (falha) {
      if (temCodigo(falha, 'MODO_RAIO_INCOMPLETO')) {
        setFaltas(faltasDoErro(falha));
        aoFaltar();
      } else {
        setErro(mensagemDoErro(falha));
      }
    } finally {
      setEnviando(false);
      setPendente(null);
    }
  }

  return (
    <section aria-label="Modo de entrega" className="flex flex-col gap-4 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8">
      <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
        <legend className="mb-3 font-titulo text-xl font-bold tracking-tight md:text-2xl">Como a loja cobra a entrega</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {MODOS_ENTREGA.map((opcao) => (
            <label
              key={opcao}
              className="flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border border-borda p-4 has-checked:border-texto has-checked:bg-fundo has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-texto"
            >
              <input
                type="radio"
                name={nome}
                checked={modo === opcao}
                onChange={() => {
                  setErro(undefined);
                  setFaltas([]);
                  setPendente(opcao);
                }}
                className="mt-1 size-5 accent-texto"
              />
              <span className="flex flex-col gap-0.5">
                <span className="text-lg font-semibold">
                  {ROTULO_DO_MODO[opcao]}
                  {modo === opcao && <span className="ml-2 rounded-full bg-texto px-2.5 py-0.5 text-sm font-semibold text-fundo">Ativo</span>}
                </span>
                <span className="text-sm text-texto-suave">{EXPLICACAO_DO_MODO[opcao]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {pendente !== null && (
        <div role="group" aria-label="Confirmar troca do modo de entrega" className="flex flex-col gap-3 rounded-xl border border-texto bg-fundo p-4">
          <p className="text-base font-semibold">
            Trocar para entrega {ROTULO_DO_MODO[pendente].toLowerCase()}? {GUARDADA[pendente]}
          </p>
          <div className="flex flex-wrap gap-2">
            <Botao autoFocus textoCarregando={enviando ? 'Trocando…' : undefined} onClick={() => void trocar(pendente)}>
              Confirmar troca
            </Botao>
            <Botao variante="secundario" disabled={enviando} onClick={() => setPendente(null)}>
              Cancelar
            </Botao>
          </div>
        </div>
      )}

      <AvisoErro mensagem={erro} />
      <OQueFalta faltas={faltas} temFaixas={temFaixas} />
    </section>
  );
}
