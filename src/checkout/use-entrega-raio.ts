import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { cepSchema, type Coordenadas } from '@/contratos';
import {
  calcularEntregaRaio,
  consultarCepRaio,
  localizarEnderecoEntrega,
  obterEnderecoPorLocalizacao,
} from '@/servicos/entrega-raio-publica.servico';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';
import { somenteDigitos } from '@/utilitarios/formatar-contato';

import type { CamposEndereco, EstadoEntrega } from './entrega';
import {
  aplicarCalculo,
  aplicarCepRaio,
  aplicarEnderecoDoAparelho,
  aplicarLocalizacao,
  AVISO_SEM_LOCALIZACAO,
  comEnderecoLembrado,
  comFalha,
  comOutroCep,
  comPinoMovido,
  comPosicaoDoAparelho,
  enderecoParaLocalizar,
  estadoRaioInicial,
  foraDoRaio,
  localPendente,
  mudaOLocal,
  paraOutroEnderecoRaio,
  semearDoBairro,
  semLocal,
  type EstadoRaio,
  type LugarRaio,
} from './entrega-raio';
import { ESPERA_PARA_LOCALIZAR_MS } from './espera-para-localizar';
import { posicaoDoAparelho } from './posicao-do-aparelho';
import { avisarModoDiferente } from './use-entrega';
import type { EnderecoLembrado } from './registro-cliente';

/** Dígitos do CEP; o resto do que for colado é ignorado. */
const DIGITOS_CEP = 8;

const OPERACOES = ['cep', 'localizar', 'calculo', 'aparelho'] as const;

type Operacao = (typeof OPERACOES)[number];

type Transicao = (atual: EstadoRaio) => EstadoRaio;

type DefinirEstado = (transicao: Transicao) => void;

/**
 * Cada operação (CEP, localizar, calcular, aparelho) vale só pela última chamada: a resposta atrasada de algo que o
 * cliente já trocou é descartada. `aoModoDiferente` roda quando o servidor diz que a loja trocou o modo de calcular
 * a entrega (MODO_ENTREGA_DIFERENTE, S6-14).
 */
function useOperacoes(setEstado: DefinirEstado, aoModoDiferente: () => void) {
  const ultimas = useRef<Partial<Record<Operacao, object>>>({});

  /** Marca uma nova chamada da operação e devolve a pergunta "ainda sou a última?". */
  function iniciar(operacao: Operacao): () => boolean {
    const desta = {};
    ultimas.current[operacao] = desta;
    return () => ultimas.current[operacao] === desta;
  }

  function disparar<T>(operacao: Operacao, chamada: Promise<T>, sucesso: (resposta: T) => Transicao, falha: (erro: unknown) => Transicao) {
    const vale = iniciar(operacao);
    chamada.then(
      (resposta) => vale() && setEstado(sucesso(resposta)),
      (erro: unknown) => {
        if (vale()) {
          setEstado(falha(erro));
          avisarModoDiferente(erro, aoModoDiferente);
        }
      },
    );
  }

  return { iniciar, disparar, cancelarTudo: () => OPERACOES.forEach(iniciar) };
}

const comAviso = (erro: unknown): Transicao => (atual) => ({ ...atual, trabalho: 'ocioso', aviso: mensagemDoErro(erro) });

type Operacoes = ReturnType<typeof useOperacoes>;

/** O cálculo da taxa pelo pino (p4, p9, p22). `silencioso`: reconferência com o resumo já mostrado; só a resposta muda a tela. */
function useCalculo(slug: string, { disparar }: Operacoes, setEstado: DefinirEstado) {
  return function calcular(ponto: Coordenadas, silencioso: boolean) {
    if (!silencioso) {
      setEstado((atual) => ({ ...atual, calculo: { etapa: 'calculando' } }));
    }
    disparar(
      'calculo',
      calcularEntregaRaio(slug, ponto),
      (calculo) => (atual) => aplicarCalculo(atual, calculo),
      (erro) => (atual) => (silencioso ? atual : comFalha(atual, mensagemDoErro(erro))),
    );
  };
}

/** "Usar minha localização" (p5): só preenche o endereço, que o cliente confere; a posição não vira o ponto de entrega. */
function useLocalizacaoDoAparelho(slug: string, { iniciar, disparar }: Operacoes, setEstado: DefinirEstado) {
  return function usarLocalizacao() {
    const vale = iniciar('aparelho');
    setEstado((atual) => ({ ...atual, trabalho: 'localizacao', aviso: null }));
    posicaoDoAparelho().then(
      (coordenadas) => {
        if (vale()) {
          iniciar('localizar');
          iniciar('calculo');
          setEstado(comPosicaoDoAparelho);
          disparar('aparelho', obterEnderecoPorLocalizacao(slug, coordenadas), (achado) => (atual) => aplicarEnderecoDoAparelho(atual, achado), comAviso);
        }
      },
      () => vale() && setEstado((atual) => ({ ...atual, trabalho: 'ocioso', aviso: AVISO_SEM_LOCALIZACAO })),
    );
  };
}

/** O endereço em texto: o CEP, que preenche o resto, e os campos. Mudar o local derruba o que valia para o anterior (S6-7). */
function useTextoDoEndereco(slug: string, { iniciar, disparar }: Operacoes, setEstado: DefinirEstado) {
  /** A resposta atrasada do ponto ou da taxa do endereço anterior não vale para o novo (S6-7). */
  function descartarLocal() {
    iniciar('localizar');
    iniciar('calculo');
  }

  function digitarCep(texto: string) {
    const cep = somenteDigitos(texto).slice(0, DIGITOS_CEP);
    const completo = cepSchema.safeParse(cep).success;
    descartarLocal();
    setEstado((atual) => ({ ...comOutroCep(atual, cep), trabalho: completo ? 'cep' : 'ocioso' }));
    if (completo) {
      disparar('cep', consultarCepRaio(slug, cep), (consulta) => (atual) => aplicarCepRaio(atual, consulta), comAviso);
    } else {
      iniciar('cep');
    }
  }

  return {
    digitarCep,
    mudarCampo(nome: keyof CamposEndereco, valor: string) {
      const outroLocal = mudaOLocal(nome);
      if (outroLocal) {
        descartarLocal();
      }
      setEstado((atual) => ({ ...(outroLocal ? semLocal(atual) : atual), campos: { ...atual.campos, [nome]: valor } }));
    },
    mudarLugar(nome: keyof LugarRaio, valor: string) {
      descartarLocal();
      setEstado((atual) => ({ ...semLocal(atual), lugar: { ...atual.lugar, [nome]: valor } }));
    },
  };
}

/**
 * Localiza sozinho o endereço completo quando o cliente para de digitar; cada endereço, uma vez só (R6-9). Só na tela
 * do endereço: quem trocou para a Retirada não gasta a cota do serviço de mapas.
 */
export function useLocalizarSozinho(raio: Pick<EntregaRaio, 'estado' | 'localizar'>) {
  const pendente = localPendente(raio.estado);
  const aoParar = useEffectEvent(raio.localizar);
  useEffect(() => {
    if (pendente === null) {
      return undefined;
    }
    const espera = setTimeout(() => aoParar(), ESPERA_PARA_LOCALIZAR_MS);
    return () => clearTimeout(espera);
  }, [pendente]);
}

/**
 * A entrega por raio do checkout (RF05, RF16, RF20): o endereço em texto, o ponto dele (com mapa só quando
 * impreciso, R6-9), a posição do aparelho e a taxa da faixa.
 */
export function useEntregaRaio(slug: string, enderecos: readonly EnderecoLembrado[], aoModoDiferente: () => void) {
  const [estado, setEstado] = useState(() => estadoRaioInicial(enderecos.length));
  const operacoes = useOperacoes(setEstado, aoModoDiferente);
  const { iniciar, disparar, cancelarTudo } = operacoes;
  const calcular = useCalculo(slug, operacoes, setEstado);
  const usarLocalizacao = useLocalizacaoDoAparelho(slug, operacoes, setEstado);
  const texto = useTextoDoEndereco(slug, operacoes, setEstado);

  function localizar() {
    const endereco = enderecoParaLocalizar(estado);
    if (endereco === null) {
      return;
    }
    setEstado((atual) => ({ ...atual, trabalho: 'localizando', calculo: { etapa: 'nenhum' } }));
    disparar(
      'localizar',
      localizarEnderecoEntrega(slug, endereco),
      (achado) => {
        if (achado.situacao === 'encontrado') {
          calcular(achado.coordenadas, false);
        }
        return (atual) => aplicarLocalizacao(atual, achado);
      },
      (erro) => (atual) => comFalha(atual, mensagemDoErro(erro)),
    );
  }

  function escolherOrigem(origem: number | 'outro') {
    cancelarTudo();
    const lembrado = typeof origem === 'number' ? enderecos[origem] : undefined;
    if (lembrado === undefined) {
      setEstado(paraOutroEnderecoRaio());
      return;
    }
    setEstado(comEnderecoLembrado(estado, lembrado, Number(origem)));
    if (lembrado.pontoEntrega !== undefined) {
      calcular(lembrado.pontoEntrega, false);
    }
  }

  /** Calcula a taxa pelo ponto de agora (se houver): "Confirmar local" (p6) e, em silêncio, a conferência da p23. */
  function calcularDoPino(silencioso: boolean) {
    if (estado.pino !== null) {
      calcular(estado.pino.coordenadas, silencioso);
    }
  }

  return {
    estado,
    escolherOrigem,
    ...texto,
    usarLocalizacao,
    localizar,
    moverPino(coordenadas: Coordenadas) {
      iniciar('calculo');
      setEstado((atual) => comPinoMovido(atual, coordenadas));
    },
    /** "Confirmar local" do endereço impreciso: só então a taxa é calculada (p6). */
    confirmar: () => calcularDoPino(false),
    /** Depois de uma falha: sem ponto, localiza de novo; com ponto, só calcula. */
    tentarDeNovo: () => (estado.pino === null ? localizar() : calcularDoPino(false)),
    /** A taxa mudou (TAXA_ENTREGA_ALTERADA, p23): calcula de novo pelo mesmo ponto. */
    recalcular: () => calcularDoPino(true),
    /** O servidor recusou o endereço por estar fora do raio (ENDERECO_FORA_DO_RAIO): só a Retirada fica. */
    marcarForaDoRaio: (mensagem: string) => setEstado((atual) => ({ ...atual, calculo: foraDoRaio(mensagem) })),
    /** O texto digitado no modo bairro segue para o modo raio (S6-14). */
    semear: (de: EstadoEntrega) => setEstado((atual) => semearDoBairro(atual, de)),
  };
}

export type EntregaRaio = ReturnType<typeof useEntregaRaio>;
