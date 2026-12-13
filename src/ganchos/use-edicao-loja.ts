'use client';

import { useRef, useState } from 'react';

import { enderecoLojaEntradaSchema, type LojaPainel } from '@/contratos';
import { useSessao } from '@/sessao/provedor-sessao';
import {
  abasComErro,
  camposComErro,
  campoParaFocar,
  type ErrosPorParte,
  mensagemDosErros,
  semErrosDaParte,
} from '@/utilitarios/erros-da-loja';
import { errosDoEnvio, type ErrosFormulario } from '@/utilitarios/erros-formulario';
import { enderecoMudou, mesmoPonto, motivoSalvarTravado } from '@/utilitarios/ponto-loja';
import {
  abaDoCampo,
  type AbaLoja,
  comPartesSalvas,
  entradaDosDados,
  mudancasDaLoja,
  PARTES_LOJA,
  type ParteLoja,
  type ParteSalva,
  rascunhoDaLoja,
  rascunhoDepoisDeSalvar,
  type RascunhoLoja,
} from '@/utilitarios/rascunho-loja';

import { camposDaParte, conferirParte, NOMES_PARTES } from './envio-partes-loja';
import { useConsultaCepLoja } from './use-consulta-cep-loja';
import { usePontoLoja } from './use-ponto-loja';

type MudarDados = (mudancas: Readonly<Record<string, string>>) => void;

/** O endereço que está sendo digitado: o CEP que o preenche, o pino no mapa e se ele difere do salvo (RF23, p11, p12). */
function useEnderecoDaLoja(loja: LojaPainel, dados: RascunhoLoja['dados'], mudarDados: MudarDados) {
  const campoNumero = useRef<HTMLInputElement>(null);
  const lido = enderecoLojaEntradaSchema.safeParse(entradaDosDados(dados).endereco);
  const endereco = lido.success ? lido.data : null;
  const ponto = usePontoLoja(loja, endereco);
  const consulta = useConsultaCepLoja(({ logradouro, bairro, cidade, uf }) => {
    mudarDados({
      ...(logradouro === null ? {} : { 'endereco.logradouro': logradouro }),
      ...(bairro === null ? {} : { 'endereco.bairro': bairro }),
      'endereco.cidade': cidade,
      'endereco.uf': uf,
    });
    // Noutra aba o campo não está na tela, e o foco fica onde a pessoa está.
    campoNumero.current?.focus();
  });
  const mudou = enderecoMudou(endereco, loja.endereco);
  const pinoConferido = ponto.confirmado ? ponto.visao.pino : null;
  return {
    endereco,
    ponto,
    consulta,
    campoNumero,
    mudou,
    pinoConferido,
    pontoMudou: pinoConferido !== null && !mesmoPonto(pinoConferido, loja.pontoLoja),
    /** No modo raio, endereço novo só se salva com o pino conferido (p12). */
    motivoTravado: motivoSalvarTravado(loja.modoEntrega, mudou, ponto.confirmado),
    /** Gravados os dados, o pino e a confirmação passam a ser os da loja devolvida. */
    aoSalvar(salvas: readonly ParteSalva[], nova: LojaPainel) {
      if (salvas.some(({ parte }) => parte === 'dados')) {
        ponto.aoSalvar(nova);
      }
    },
    descartar() {
      ponto.descartar();
      consulta.descartar();
    },
  };
}

type EnderecoEditado = ReturnType<typeof useEnderecoDaLoja>;
type Chamar = ReturnType<typeof useSessao>['chamarAutenticado'];

interface Envio {
  readonly parte: ParteLoja;
  readonly enviar: (tokenAcesso: string) => Promise<LojaPainel>;
}

/** Confere todas as partes mudadas antes de enviar: com erro em qualquer uma, nada vai. */
function conferirPartes(partes: readonly ParteLoja[], rascunho: RascunhoLoja, { pinoConferido, motivoTravado }: EnderecoEditado) {
  const envios: Envio[] = [];
  const erros: Partial<Record<ParteLoja, ErrosFormulario>> = {};
  for (const parte of partes) {
    const conferida = conferirParte(parte, rascunho, pinoConferido);
    if ('erros' in conferida) {
      erros[parte] = conferida.erros;
    } else if (parte === 'dados' && motivoTravado !== undefined) {
      erros[parte] = { campos: { pontoLoja: motivoTravado } };
    } else {
      envios.push({ parte, enviar: conferida.enviar });
    }
  }
  return { envios, erros };
}

/** Todas as rotas ao mesmo tempo; a falha de uma não impede as outras. */
async function enviarPartes(envios: readonly Envio[], rascunho: RascunhoLoja, chamar: Chamar) {
  const salvas: ParteSalva[] = [];
  const falhas: Partial<Record<ParteLoja, ErrosFormulario>> = {};
  await Promise.all(
    envios.map(({ parte, enviar }) =>
      chamar(enviar).then(
        (loja) => salvas.push({ parte, loja }),
        (erro: unknown) => {
          falhas[parte] = errosDoEnvio(erro, camposDaParte(parte, rascunho));
        },
      ),
    ),
  );
  return { salvas, falhas };
}

/**
 * Os campos das três abas da tela Loja num rascunho só (R6-11): o que mudou, "Salvar alterações" (só as rotas das
 * partes mudadas, ao mesmo tempo) e "Descartar". A falha de uma parte não desfaz as outras: ela continua na tela.
 */
export function useEdicaoLoja(loja: LojaPainel, trocarLoja: (mudar: (atual: LojaPainel) => LojaPainel) => void, abaInicial: AbaLoja) {
  const { chamarAutenticado } = useSessao();
  const [rascunho, setRascunho] = useState(() => rascunhoDaLoja(loja));
  const [aba, setAba] = useState(abaInicial);
  const [erros, setErros] = useState<ErrosPorParte>({});
  const [salvando, setSalvando] = useState(false);
  // Um objeto novo a cada pedido: focar duas vezes o mesmo campo, ou salvar duas vezes seguidas, também conta.
  const [foco, setFoco] = useState<{ readonly campo: string } | null>(null);
  const [salvo, setSalvo] = useState<object | null>(null);

  function mudar<P extends ParteLoja>(parte: P, transformar: (atual: RascunhoLoja[P]) => RascunhoLoja[P]) {
    setErros((atuais) => semErrosDaParte(atuais, parte));
    setSalvo(null);
    setRascunho((atual) => ({ ...atual, [parte]: transformar(atual[parte]) }));
  }
  const mudarDados: MudarDados = (mudancas) => mudar('dados', (atuais) => ({ ...atuais, ...mudancas }));
  const endereco = useEnderecoDaLoja(loja, rascunho.dados, mudarDados);
  const { partes, abas: abasMudadas } = mudancasDaLoja(rascunho, loja, endereco.pontoMudou);

  function irPara(campo: string) {
    setAba(abaDoCampo(campo));
    setFoco({ campo });
  }

  function mostrar(novos: ErrosPorParte) {
    setErros(novos);
    const campo = campoParaFocar(novos, PARTES_LOJA.flatMap((parte) => camposDaParte(parte, rascunho)), aba);
    if (campo !== undefined) {
      irPara(campo);
    }
  }

  function receber(salvas: readonly ParteSalva[]) {
    const nova = comPartesSalvas(loja, salvas);
    trocarLoja((atual) => comPartesSalvas(atual, salvas));
    setRascunho((atual) => rascunhoDepoisDeSalvar(atual, rascunho, nova, salvas.map(({ parte }) => parte)));
    endereco.aoSalvar(salvas, nova);
  }

  async function salvar() {
    const { envios, erros: recusadas } = conferirPartes(partes, rascunho, endereco);
    if (Object.keys(recusadas).length > 0) {
      mostrar(recusadas);
      return;
    }
    setErros({});
    setSalvando(true);
    const { salvas, falhas } = await enviarPartes(envios, rascunho, chamarAutenticado);
    setSalvando(false);
    receber(salvas);
    if (Object.keys(falhas).length > 0) {
      mostrar(falhas);
    } else {
      setSalvo({});
    }
  }

  /** O lojista conferiu o pino (p12): o erro que pedia isso já não vale. */
  function conferirPino(conferido: boolean) {
    setErros((atuais) => semErrosDaParte(atuais, 'dados'));
    endereco.ponto.setConfirmado(conferido);
  }

  function descartar() {
    setErros({});
    setRascunho(rascunhoDaLoja(loja));
    endereco.descartar();
  }

  return {
    rascunho,
    mudar,
    mudarDados,
    conferirPino,
    endereco,
    aba,
    setAba,
    irPara,
    foco,
    abasMudadas,
    abasComErro: abasComErro(erros),
    erros: camposComErro(erros),
    mensagemErro: mensagemDosErros(erros, NOMES_PARTES),
    temMudancas: partes.length > 0,
    salvando,
    salvo,
    esquecerSalvo: () => setSalvo(null),
    salvar,
    descartar,
  };
}

export type EdicaoLoja = ReturnType<typeof useEdicaoLoja>;
