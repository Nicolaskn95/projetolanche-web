'use client';

import { type InputHTMLAttributes, useRef, useState } from 'react';

import {
  atualizarDadosLojaEntradaSchema,
  type EnderecoLoja,
  enderecoLojaEntradaSchema,
  type LojaPainel,
} from '@/contratos';
import { CampoCep, CampoTelefone } from '@/componentes/base/campo-mascarado';
import { CampoNumeroEndereco } from '@/componentes/base/campo-numero-endereco';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { usePontoLoja } from '@/ganchos/use-ponto-loja';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { AVISOS_CEP, useConsultaCepLoja } from '@/ganchos/use-consulta-cep-loja';
import { atualizarDadosLoja } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { formatarCep, formatarTelefone, somenteDigitos } from '@/utilitarios/formatar-contato';
import { numeroEnderecoGravado } from '@/utilitarios/mascaras';
import { enderecoMudou, motivoSalvarTravado, notasDoMapa } from '@/utilitarios/ponto-loja';

import { CartaoFormulario } from './cartao-formulario';
import { SecaoMapaLoja } from './secao-mapa-loja';

/** Id do cartão: alvo do link do aviso "Falta o endereço da loja" (R4-2). */
export const ANCORA_CONTATO_ENDERECO = 'contato-e-endereco';

interface DefinicaoCampo extends InputHTMLAttributes<HTMLInputElement> {
  /** Nome no formulário e caminho dos erros da API (`endereco.cep`). */
  readonly nome: string;
  readonly rotulo: string;
  readonly dica?: string;
  /** Largura na grade de 6 colunas, a partir da tela pequena. */
  readonly className: string;
}

/** Os campos que não têm máscara, em ordem de tela. Telefone, CEP e número têm componente próprio. */
const CAMPOS_DE_TEXTO: readonly DefinicaoCampo[] = [
  {
    nome: 'endereco.logradouro',
    rotulo: 'Rua',
    autoComplete: 'address-line1',
    className: 'sm:col-span-6',
  },
  {
    nome: 'endereco.complemento',
    rotulo: 'Complemento',
    dica: 'Opcional.',
    required: false,
    autoComplete: 'address-line2',
    className: 'sm:col-span-6',
  },
  {
    nome: 'endereco.bairro',
    rotulo: 'Bairro',
    autoComplete: 'address-level3',
    className: 'sm:col-span-6',
  },
  {
    nome: 'endereco.cidade',
    rotulo: 'Cidade',
    autoComplete: 'address-level2',
    className: 'sm:col-span-4',
  },
  {
    nome: 'endereco.uf',
    rotulo: 'UF',
    autoComplete: 'address-level1',
    autoCapitalize: 'characters',
    maxLength: 2,
    className: 'sm:col-span-2',
  },
];

/** Os campos, na ordem da tela (o foco vai para o primeiro com erro). */
const CAMPOS = [
  'nome',
  'telefone',
  'endereco.cep',
  'endereco.numero',
  ...CAMPOS_DE_TEXTO.map((campo) => campo.nome),
  'pontoLoja',
];

/** Loja que ainda não preencheu o endereço: os campos começam em branco. */
const ENDERECO_EM_BRANCO: Record<Exclude<keyof EnderecoLoja, 'complemento'>, string> & {
  readonly complemento: null;
} = {
  cep: '',
  logradouro: '',
  numero: '',
  complemento: null,
  bairro: '',
  cidade: '',
  uf: '',
};

/** O que a loja já tem, formatado para leitura, no nome de cada campo. */
function valoresIniciais({ nome, telefone, endereco }: LojaPainel): Record<string, string> {
  const { cep, logradouro, numero, complemento, bairro, cidade, uf } =
    endereco === null ? ENDERECO_EM_BRANCO : endereco;
  return {
    nome,
    telefone: telefone === null ? '' : formatarTelefone(telefone),
    'endereco.cep': formatarCep(cep),
    'endereco.logradouro': logradouro,
    'endereco.numero': numeroEnderecoGravado(numero),
    'endereco.complemento': complemento === null ? '' : complemento,
    'endereco.bairro': bairro,
    'endereco.cidade': cidade,
    'endereco.uf': uf,
  };
}

/** Do que foi digitado para a entrada da rota: só dígitos, UF maiúscula, complemento vazio é nulo. */
function montarDadosLoja(campos: Record<string, string>) {
  return {
    nome: campos.nome,
    telefone: somenteDigitos(campos.telefone),
    endereco: {
      cep: somenteDigitos(campos['endereco.cep']),
      logradouro: campos['endereco.logradouro'],
      numero: campos['endereco.numero'],
      complemento: campos['endereco.complemento'] || null,
      bairro: campos['endereco.bairro'],
      cidade: campos['endereco.cidade'],
      uf: campos['endereco.uf'].toUpperCase(),
    },
  };
}

interface PropriedadesFormularioDadosLoja {
  readonly loja: LojaPainel;
  /** Recebe a loja que a rota devolveu (o aviso de loja sem endereço depende dela, E2-9). */
  readonly aoSalvar: (loja: LojaPainel) => void;
}

/** Nome, telefone e endereço da loja (RF23). Começa preenchido com o que a loja já tem. */
export function FormularioDadosLoja({ loja, aoSalvar }: PropriedadesFormularioDadosLoja) {
  const { chamarAutenticado } = useSessao();
  const [valores, setValores] = useState(() => valoresIniciais(loja));
  const campoNumero = useRef<HTMLInputElement>(null);
  const dadosDaTela = montarDadosLoja(valores);
  const enderecoDaTela = enderecoLojaEntradaSchema.safeParse(dadosDaTela.endereco);
  const endereco = enderecoDaTela.success ? enderecoDaTela.data : null;
  const ponto = usePontoLoja(loja, endereco);
  const { pino } = ponto.visao;
  const mudou = enderecoMudou(endereco, loja.endereco);
  const { erros, enviando, concluido, aoEnviar, limparAvisos } = useEnvioFormulario({
    esquema: atualizarDadosLojaEntradaSchema,
    campos: CAMPOS,
    // O pino vai junto só quando o lojista o conferiu (p12); sem ele, o servidor decide pelo modo (S6-3).
    montarEntrada: (campos) => ({
      ...montarDadosLoja(campos),
      ...(ponto.confirmado && pino !== null ? { pontoLoja: pino } : {}),
    }),
    enviar: (entrada) => chamarAutenticado((token) => atualizarDadosLoja(token, entrada)),
    aoConcluir: (salva) => {
      ponto.aoSalvar(salva);
      aoSalvar(salva);
    },
    continuaNaTela: true,
  });
  const consulta = useConsultaCepLoja(({ logradouro, bairro, cidade, uf }) => {
    setValores((atuais) => ({
      ...atuais,
      'endereco.logradouro': logradouro === null ? atuais['endereco.logradouro'] : logradouro,
      'endereco.bairro': bairro === null ? atuais['endereco.bairro'] : bairro,
      'endereco.cidade': cidade,
      'endereco.uf': uf,
    }));
    (campoNumero.current as HTMLInputElement).focus();
  });

  function mudar(nome: string, valor: string) {
    limparAvisos();
    setValores((atuais) => ({ ...atuais, [nome]: valor }));
  }

  return (
    <CartaoFormulario
      nivelTitulo="h3"
      ancora={ANCORA_CONTATO_ENDERECO}
      titulo="Contato e endereço"
      descricao="Aparecem no cardápio para o cliente saber como falar com você e onde fica a loja."
      erroGeral={erros.geral}
      enviando={enviando}
      motivoTravado={motivoSalvarTravado(loja.modoEntrega, mudou, ponto.confirmado)}
      avisoConcluido={concluido ? 'Dados salvos.' : undefined}
      rotuloBotao="Salvar dados"
      textoEnviando="Salvando…"
      aoEnviar={(evento) => void aoEnviar(evento)}
    >
      <div className="grid gap-5 sm:grid-cols-6">
        <CampoTexto
          rotulo="Nome da loja"
          nome="nome"
          required
          autoComplete="organization"
          className="sm:col-span-6"
          value={valores.nome}
          onChange={(evento) => mudar('nome', evento.target.value)}
          erro={erros.campos.nome}
        />
        <CampoTelefone
          rotulo="Telefone"
          nome="telefone"
          required
          dica="Com DDD. É o número que o cliente vê."
          className="sm:col-span-6"
          valor={valores.telefone}
          aoMudar={(texto) => mudar('telefone', texto)}
          erro={erros.campos.telefone}
        />
        <CampoCep
          rotulo="CEP"
          nome="endereco.cep"
          required
          className="sm:col-span-3"
          valor={valores['endereco.cep']}
          aoMudar={(texto) => {
            mudar('endereco.cep', texto);
            consulta.aoMudarCep(texto);
          }}
          erro={erros.campos['endereco.cep']}
        />
        <CampoNumeroEndereco
          rotulo="Número"
          nome="endereco.numero"
          className="sm:col-span-3"
          valor={valores['endereco.numero']}
          aoMudar={(valor) => mudar('endereco.numero', valor)}
          referencia={campoNumero}
          erro={erros.campos['endereco.numero']}
        />
        <p aria-live="polite" className="text-sm text-texto-suave sm:col-span-6 empty:hidden">
          {AVISOS_CEP[consulta.situacao]}
        </p>
        {CAMPOS_DE_TEXTO.map(({ nome, ...campo }) => (
          <CampoTexto
            key={nome}
            nome={nome}
            required
            {...campo}
            value={valores[nome]}
            onChange={(evento) => mudar(nome, evento.target.value)}
            erro={erros.campos[nome]}
          />
        ))}
        {(loja.endereco !== null || endereco !== null) && (
          <SecaoMapaLoja
            visao={ponto.visao}
            confirmado={ponto.confirmado}
            aoConfirmar={ponto.setConfirmado}
            aoMoverPino={ponto.moverPino}
            aoLocalizar={ponto.localizar}
            localizando={ponto.localizando}
            podeLocalizar={endereco !== null}
            erro={erros.campos.pontoLoja}
            notas={notasDoMapa({
              modo: loja.modoEntrega,
              lojaTemEndereco: loja.endereco !== null,
              pontoGravado: loja.pontoLoja,
              pino,
              mudou,
              confirmado: ponto.confirmado,
            })}
          />
        )}
      </div>
    </CartaoFormulario>
  );
}
