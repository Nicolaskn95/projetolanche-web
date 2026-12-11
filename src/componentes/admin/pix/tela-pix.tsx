'use client';

import { type FormEvent, useRef, useState } from 'react';

import { SecaoCardapio } from '@/componentes/painel/cardapio/secao-cardapio';
import { TelaDoPainel } from '@/componentes/painel/tela-do-painel';
import { Botao } from '@/componentes/base/botao';
import { CampoSelecao } from '@/componentes/base/campo-selecao';
import {
  type ConfiguracaoPixPlataforma,
  PROVEDORES_PIX,
  type ProvedorPix,
  ROTULOS_PROVEDOR_PIX,
} from '@/contratos';
import { useAcaoPorVez } from '@/ganchos/use-acao-por-vez';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { obterConfiguracaoPix, salvarConfiguracaoPix } from '@/servicos/configuracao-pix.servico';

import { DialogoDesligarPix } from './dialogo-desligar-pix';
import { DialogoTrocarProvedorPix } from './dialogo-trocar-provedor-pix';

interface PropriedadesConfiguracaoPix {
  readonly configuracao: ConfiguracaoPixPlataforma;
  readonly acoes: AcoesRecurso<ConfiguracaoPixPlataforma>;
}

type Confirmacao = 'desligar' | 'trocar';

/** Desligar vale para todas as lojas, e trocar o provedor as deixa sem PIX até reconectar: ambos pedem confirmação. */
function confirmacaoNecessaria(salvo: ConfiguracaoPixPlataforma, novo: ConfiguracaoPixPlataforma): Confirmacao | null {
  if (salvo.ativo && !novo.ativo) {
    return 'desligar';
  }
  return novo.ativo && novo.provedor !== salvo.provedor ? 'trocar' : null;
}

interface PropriedadesDialogoDaConfirmacao {
  readonly tipo: Confirmacao;
  readonly atual: ProvedorPix;
  readonly novo: ProvedorPix;
  readonly ocupado: boolean;
  readonly aoConfirmar: () => void;
  readonly aoFechar: () => void;
}

function DialogoDaConfirmacao({ tipo, atual, novo, ...resto }: PropriedadesDialogoDaConfirmacao) {
  return tipo === 'desligar' ? (
    <DialogoDesligarPix {...resto} />
  ) : (
    <DialogoTrocarProvedorPix atual={atual} novo={novo} {...resto} />
  );
}

/** "PIX na plataforma" e o provedor, salvos juntos. Desligar e trocar o provedor pedem confirmação, porque valem para todas as lojas. */
function ConfiguracaoPix({ configuracao, acoes: { atualizar } }: PropriedadesConfiguracaoPix) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const [ativo, setAtivo] = useState(configuracao.ativo);
  const [provedor, setProvedor] = useState<ProvedorPix>(configuracao.provedor);
  const [confirmando, setConfirmando] = useState<Confirmacao | null>(null);
  const { ocupado, aviso, executar } = useAcaoPorVez();

  function gravar() {
    return executar(
      (token) => salvarConfiguracaoPix(token, { ativo, provedor }),
      (salvo) => {
        atualizar(() => salvo);
        return 'PIX da plataforma salvo.';
      },
    );
  }

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    const confirmacao = confirmacaoNecessaria(configuracao, { ativo, provedor });
    if (confirmacao) {
      setConfirmando(confirmacao);
      return;
    }
    void gravar();
  }

  return (
    <SecaoCardapio
      titulo="PIX na plataforma"
      descricao="Vale para todas as lojas, na hora."
      aviso={aviso}
      refTitulo={titulo}
    >
      <form noValidate aria-label="PIX da plataforma" onSubmit={aoEnviar} className="flex flex-col gap-5">
        <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base font-semibold">
          <input
            type="checkbox"
            checked={ativo}
            onChange={(evento) => setAtivo(evento.target.checked)}
            className="size-5 cursor-pointer accent-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto"
          />
          PIX na plataforma
        </label>
        <CampoSelecao
          rotulo="Provedor"
          nome="provedor"
          dica="O lojista conecta a própria conta nesse provedor."
          value={provedor}
          onChange={(evento) => setProvedor(evento.target.value as ProvedorPix)}
        >
          {PROVEDORES_PIX.map((valor) => (
            <option key={valor} value={valor}>
              {ROTULOS_PROVEDOR_PIX[valor]}
            </option>
          ))}
        </CampoSelecao>
        <Botao
          type="submit"
          textoCarregando={ocupado && confirmando === null ? 'Salvando…' : undefined}
          className="min-h-12 self-start"
        >
          Salvar
        </Botao>
      </form>
      {confirmando && (
        <DialogoDaConfirmacao
          tipo={confirmando}
          atual={configuracao.provedor}
          novo={provedor}
          ocupado={ocupado}
          aoConfirmar={() => void gravar().then(() => setConfirmando(null))}
          aoFechar={() => setConfirmando(null)}
        />
      )}
    </SecaoCardapio>
  );
}

const TEXTOS_TELA = {
  titulo: 'PIX',
  descricao: 'Liga ou desliga o PIX na plataforma inteira e define o provedor em que as lojas conectam a conta.',
  textoCarregando: 'Carregando a definição de PIX…',
  tituloFalha: 'Não foi possível abrir a definição de PIX',
} as const;

/** PIX definido pelo Super Admin para a plataforma inteira (seção 1.1, E6-11 (a)). */
export function TelaPix() {
  return (
    <TelaDoPainel {...TEXTOS_TELA} buscar={obterConfiguracaoPix}>
      {(configuracao, acoes) => <ConfiguracaoPix configuracao={configuracao} acoes={acoes} />}
    </TelaDoPainel>
  );
}
