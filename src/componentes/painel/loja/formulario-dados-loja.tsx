'use client';

import type { InputHTMLAttributes } from 'react';

import { atualizarDadosLojaEntradaSchema, type EnderecoLoja, type LojaPainel } from '@/contratos';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { atualizarDadosLoja } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { formatarCep, formatarTelefone, somenteDigitos } from '@/utilitarios/formatar-contato';

import { CartaoFormulario } from './cartao-formulario';

interface DefinicaoCampo extends InputHTMLAttributes<HTMLInputElement> {
  /** Nome no formulário e caminho dos erros da API (`endereco.cep`). */
  readonly nome: string;
  readonly rotulo: string;
  readonly dica?: string;
  /** Largura na grade de 6 colunas, a partir da tela pequena. */
  readonly className: string;
}

/** Os campos, na ordem da tela (o foco vai para o primeiro com erro). */
const DEFINICAO_CAMPOS: readonly DefinicaoCampo[] = [
  { nome: 'nome', rotulo: 'Nome da loja', autoComplete: 'organization', className: 'sm:col-span-6' },
  {
    nome: 'telefone',
    rotulo: 'Telefone',
    dica: 'Com DDD. É o número que o cliente vê.',
    type: 'tel',
    inputMode: 'tel',
    autoComplete: 'tel-national',
    className: 'sm:col-span-6',
  },
  {
    nome: 'endereco.cep',
    rotulo: 'CEP',
    inputMode: 'numeric',
    autoComplete: 'postal-code',
    className: 'sm:col-span-3',
  },
  { nome: 'endereco.numero', rotulo: 'Número', className: 'sm:col-span-3' },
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

const CAMPOS = DEFINICAO_CAMPOS.map((campo) => campo.nome);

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
    'endereco.numero': numero,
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
  const { erros, enviando, concluido, aoEnviar } = useEnvioFormulario({
    esquema: atualizarDadosLojaEntradaSchema,
    campos: CAMPOS,
    montarEntrada: montarDadosLoja,
    enviar: (entrada) => chamarAutenticado((token) => atualizarDadosLoja(token, entrada)),
    aoConcluir: aoSalvar,
    continuaNaTela: true,
  });
  const iniciais = valoresIniciais(loja);

  return (
    <CartaoFormulario
      titulo="Contato e endereço"
      descricao="Aparecem no cardápio para o cliente saber como falar com você e onde fica a loja."
      erroGeral={erros.geral}
      enviando={enviando}
      avisoConcluido={concluido ? 'Dados salvos.' : undefined}
      rotuloBotao="Salvar dados"
      textoEnviando="Salvando…"
      aoEnviar={(evento) => void aoEnviar(evento)}
    >
      <div className="grid gap-5 sm:grid-cols-6">
        {DEFINICAO_CAMPOS.map(({ nome, ...campo }) => (
          <CampoTexto
            key={nome}
            nome={nome}
            required
            {...campo}
            defaultValue={iniciais[nome]}
            erro={erros.campos[nome]}
          />
        ))}
      </div>
    </CartaoFormulario>
  );
}
