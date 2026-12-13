'use client';

import { type FormEvent, useId, useState } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { LinkTexto } from '@/componentes/base/link-texto';
import { Mapa } from '@/componentes/mapa/mapa';
import { type ConfiguracaoEntrega, type FaixaDistancia, MAXIMO_FAIXAS_DISTANCIA } from '@/contratos';
import { useSessao } from '@/sessao/provedor-sessao';
import { salvarFaixasDistancia } from '@/servicos/entregas.servico';
import { errosDoEnvio } from '@/utilitarios/erros-formulario';
import {
  derivarRascunho,
  errosDaListaFinal,
  errosDasLinhas,
  type ErrosLinhas,
  LINHA_FAIXA_VAZIA,
  type LinhaFaixa as TextosFaixa,
  linhaDaFaixa,
  metrosEmKm,
  raioDaAlca,
  resumoDaAlteracao,
  zoomParaRaio,
} from '@/utilitarios/faixas-entrega';

import { BotaoLinha } from '../cardapio/botao-linha';
import { ListaFaixas } from './lista-faixas';

/** Zoom do mapa enquanto não há raio válido (uma faixa ainda em branco). */
const ZOOM_SEM_RAIO = 14;
export const LEGENDA_DO_RAIO = 'Referência aproximada: a entrega vale pela distância nas ruas.';

interface PropriedadesSecaoFaixas {
  readonly configuracao: ConfiguracaoEntrega;
  /** A configuração que o servidor devolveu depois de salvar. */
  readonly aoSalvar: (configuracao: ConfiguracaoEntrega) => void;
}

function linhasIniciais(faixas: readonly FaixaDistancia[]): TextosFaixa[] {
  return faixas.length === 0 ? [LINHA_FAIXA_VAZIA] : faixas.map(linhaDaFaixa);
}

function camposDeErro(quantidade: number): string[] {
  return Array.from({ length: quantidade }, (_, i) => [`faixas.${i}.tetoMetros`, `faixas.${i}.taxa`]).flat();
}

/** Mapa do raio: o Ponto da loja fixo e o círculo (p4, p21); sem o ponto, o que falta e o atalho. */
interface PropriedadesMapaDoRaio {
  readonly pontoLoja: ConfiguracaoEntrega['pontoLoja'];
  readonly raioMetros: number | undefined;
  readonly aoArrastarRaio: (metros: number) => void;
}

function MapaDoRaio({ pontoLoja, raioMetros, aoArrastarRaio }: PropriedadesMapaDoRaio) {
  if (pontoLoja === null) {
    return (
      <p role="note" className="rounded-xl border border-alerta/40 bg-alerta-fundo px-4 py-3 text-sm font-medium text-alerta">
        O mapa do raio aparece depois que o ponto da loja for confirmado.{' '}
        <LinkTexto href="/painel/loja#contato-e-endereco">Confirme o ponto da loja no mapa</LinkTexto>
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <Mapa
        rotulo="Mapa do raio de entrega"
        rotuloPino="Ponto da loja"
        centro={pontoLoja}
        zoom={raioMetros === undefined ? ZOOM_SEM_RAIO : zoomParaRaio(raioMetros, pontoLoja.latitude)}
        pino={{ coordenadas: pontoLoja, arrastavel: false }}
        circuloMetros={raioMetros}
        aoMudarCirculo={aoArrastarRaio}
      />
      <p className="text-sm text-texto-suave">{LEGENDA_DO_RAIO}</p>
    </div>
  );
}

function AcrescentarFaixa({ quantidade, aoAcrescentar }: { readonly quantidade: number; readonly aoAcrescentar: () => void }) {
  const noLimite = quantidade >= MAXIMO_FAIXAS_DISTANCIA;
  return (
    <>
      <BotaoLinha travado={noLimite} onClick={aoAcrescentar} className="self-start">
        Acrescentar faixa
      </BotaoLinha>
      {noLimite && <p className="text-sm text-texto-suave">Limite de {MAXIMO_FAIXAS_DISTANCIA} faixas.</p>}
    </>
  );
}

interface PropriedadesConfirmacaoFaixas {
  readonly resumo: string;
  readonly enviando: boolean;
  readonly aoConfirmar: () => void;
  readonly aoVoltar: () => void;
}

/** A pergunta antes de salvar, com o resumo do que muda (p8). */
function ConfirmacaoFaixas({ resumo, enviando, aoConfirmar, aoVoltar }: PropriedadesConfirmacaoFaixas) {
  return (
    <div role="group" aria-label="Confirmar alteração das faixas" className="flex flex-col gap-3 rounded-xl border border-texto bg-fundo p-4">
      <p className="text-base font-semibold">Salvar as faixas? {resumo}.</p>
      <div className="flex flex-wrap gap-2">
        <Botao autoFocus textoCarregando={enviando ? 'Salvando…' : undefined} onClick={aoConfirmar}>
          Confirmar e salvar
        </Botao>
        <Botao variante="secundario" disabled={enviando} onClick={aoVoltar}>
          Voltar
        </Botao>
      </div>
    </div>
  );
}

/**
 * Faixas de distância e raio da entrega (RF11; p4, p7, p8, p16, p17, p25). O raio é o teto da última faixa; mudar o
 * raio mostra a prévia (intacta, ajustada, removida) e nada vai ao servidor até Salvar, que antes pergunta com o resumo.
 */
export function SecaoFaixasEntrega({ configuracao, aoSalvar }: PropriedadesSecaoFaixas) {
  const { chamarAutenticado } = useSessao();
  const idTitulo = useId();
  const [linhas, setLinhas] = useState(() => linhasIniciais(configuracao.faixas));
  // O que o lojista digitou em "Raio (km)"; `null` acompanha o teto da última faixa.
  const [raioDigitado, setRaioDigitado] = useState<string | null>(null);
  const [erros, setErros] = useState<{ readonly linhas: ErrosLinhas; readonly geral?: string }>({ linhas: {} });
  const [resumo, setResumo] = useState<string | null>(null);
  const [anuncio, setAnuncio] = useState('');
  const [enviando, setEnviando] = useState(false);

  const { base, previa, finais, raioMetros, raioTexto, erroRaio, linhasMostradas } = derivarRascunho(linhas, raioDigitado);

  /** Edita a lista de linhas; a prévia em andamento vira a lista (o lojista passou a mexer nas faixas). */
  function editar(mudar: (atuais: TextosFaixa[]) => TextosFaixa[]) {
    setLinhas(mudar([...linhasMostradas]));
    setRaioDigitado(null);
    setResumo(null);
    setErros({ linhas: {} });
  }

  function mudarCampo(indice: number, campo: 'teto' | 'taxa', texto: string) {
    editar((atuais) => atuais.map((linha, i) => (i === indice ? { ...linha, [campo]: texto } : linha)));
  }

  function mudarRaio(texto: string) {
    setRaioDigitado(texto);
    setResumo(null);
    setErros({ linhas: {} });
  }

  async function enviar(faixas: readonly FaixaDistancia[]) {
    setEnviando(true);
    try {
      const nova = await chamarAutenticado((token) => salvarFaixasDistancia(token, faixas));
      aoSalvar(nova);
      setLinhas(linhasIniciais(nova.faixas));
      setRaioDigitado(null);
      setResumo(null);
      setAnuncio('Faixas de distância salvas.');
    } catch (erro) {
      const { campos, geral } = errosDoEnvio(erro, camposDeErro(faixas.length));
      setErros({ linhas: campos as ErrosLinhas, geral });
      setResumo(null);
    } finally {
      setEnviando(false);
    }
  }

  function pedirConfirmacao(evento: FormEvent) {
    evento.preventDefault();
    setAnuncio('');
    if (finais === null) {
      setErros({ linhas: errosDasLinhas(linhas) });
      return;
    }
    const recusa = errosDaListaFinal(finais);
    if (recusa !== null) {
      setErros(recusa);
      return;
    }
    const texto = resumoDaAlteracao(configuracao.faixas, finais);
    if (texto === '') {
      setAnuncio('Nada mudou nas faixas.');
      return;
    }
    setErros({ linhas: {} });
    setResumo(texto);
  }

  return (
    <section id="faixas-entrega" aria-labelledby={idTitulo} className="flex flex-col gap-6 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8">
      <div className="flex flex-col gap-1.5">
        <h2 id={idTitulo} className="font-titulo text-xl font-bold tracking-tight md:text-2xl">
          Faixas de distância
        </h2>
        <p className="max-w-prose text-base leading-relaxed text-texto-suave">
          O valor da entrega depende da distância pelas ruas até o cliente. O raio de entrega é o limite da última faixa; uma faixa só vale uma taxa única para o raio todo.
        </p>
      </div>

      <form noValidate aria-label="Faixas de distância" onSubmit={pedirConfirmacao} className="@container flex flex-col gap-5">
        <AvisoErro mensagem={erros.geral} />
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <div className="flex flex-col gap-4">
            <CampoTexto
              rotulo="Raio (km)"
              nome="raio"
              inputMode="decimal"
              autoComplete="off"
              disabled={base === null}
              dica={base === null ? 'Corrija as faixas para mudar o raio.' : 'Mude o raio para ver o que acontece com as faixas antes de salvar.'}
              value={raioTexto}
              onChange={(evento) => mudarRaio(evento.target.value)}
              erro={erroRaio}
            />
            <ListaFaixas
              linhas={linhasMostradas}
              previa={previa}
              base={base}
              finais={finais}
              erros={erros.linhas}
              aoMudar={mudarCampo}
              aoExcluir={(indice) => editar((atuais) => atuais.filter((_, i) => i !== indice))}
            />
            <AcrescentarFaixa quantidade={linhasMostradas.length} aoAcrescentar={() => editar((atuais) => [...atuais, LINHA_FAIXA_VAZIA])} />
          </div>
          <div className="lg:sticky lg:top-22">
            <MapaDoRaio pontoLoja={configuracao.pontoLoja} raioMetros={raioMetros} aoArrastarRaio={(metros) => mudarRaio(metrosEmKm(raioDaAlca(metros)))} />
          </div>
        </div>

        {resumo === null ? (
          <Botao type="submit" className="self-start">
            Salvar faixas
          </Botao>
        ) : (
          <ConfirmacaoFaixas resumo={resumo} enviando={enviando} aoConfirmar={() => void enviar(finais as FaixaDistancia[])} aoVoltar={() => setResumo(null)} />
        )}
        <p role="status" className="text-sm font-semibold text-texto-suave empty:hidden">
          {anuncio}
        </p>
      </form>
    </section>
  );
}
