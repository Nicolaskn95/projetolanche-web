/*
 * O rascunho da tela Loja (R6-11), em funções puras: o que está digitado nas abas, o que mudou em relação à loja
 * salva e a parte da loja que cada rota grava. Os nomes dos campos são os das entradas das rotas, para o erro da API
 * cair no campo certo.
 */
import type { EnderecoLoja, HorariosSemana, LojaPainel } from '@/contratos';

import { formatarCep, formatarTelefone, somenteDigitos } from './formatar-contato';
import { numeroEnderecoGravado } from './mascaras';
import { textosDasRegras, type TextosRegrasPedido } from './regras-pedido';

export const ABAS_LOJA = ['dados', 'pedidos', 'funcionamento', 'endereco'] as const;

export type AbaLoja = (typeof ABAS_LOJA)[number];

export const NOMES_ABAS: Readonly<Record<AbaLoja, string>> = {
  dados: 'Dados da loja',
  pedidos: 'Pedidos',
  funcionamento: 'Funcionamento',
  endereco: 'Endereço',
};

/** Cada parte tem a sua rota: só vai à API a que mudou. */
export const PARTES_LOJA = ['dados', 'regras', 'prazo', 'faixas', 'horarios'] as const;

export type ParteLoja = (typeof PARTES_LOJA)[number];

export const CAMPO_PRAZO = 'prazoAceiteMinutos';
export const CAMPO_AMARELO = 'faixasAceite.percentualAmarelo';
export const CAMPO_VERMELHO = 'faixasAceite.percentualVermelho';

/** O que está na tela, como texto digitado; cada parte é um objeto próprio, trocado a cada mudança. */
export interface RascunhoLoja {
  readonly dados: Readonly<Record<string, string>>;
  readonly regras: TextosRegrasPedido;
  readonly prazo: Readonly<Record<typeof CAMPO_PRAZO, string>>;
  readonly faixas: Readonly<Record<typeof CAMPO_AMARELO | typeof CAMPO_VERMELHO, string>>;
  readonly horarios: HorariosSemana;
}

/** Loja que ainda não preencheu o endereço: os campos começam em branco. */
const ENDERECO_EM_BRANCO: EnderecoLoja = {
  cep: '',
  logradouro: '',
  numero: '',
  complemento: null,
  bairro: '',
  cidade: '',
  uf: '' as EnderecoLoja['uf'],
};

function textoOuVazio(texto: string | null): string {
  return texto === null ? '' : texto;
}

function textosDosDados({ nome, telefone, endereco }: LojaPainel): RascunhoLoja['dados'] {
  const { cep, logradouro, numero, complemento, bairro, cidade, uf } = endereco === null ? ENDERECO_EM_BRANCO : endereco;
  return {
    nome,
    telefone: formatarTelefone(textoOuVazio(telefone)),
    'endereco.cep': formatarCep(cep),
    'endereco.logradouro': logradouro,
    'endereco.numero': numeroEnderecoGravado(numero),
    'endereco.complemento': textoOuVazio(complemento),
    'endereco.bairro': bairro,
    'endereco.cidade': cidade,
    'endereco.uf': uf,
  };
}

/** A loja salva, como os campos a mostram. */
export function rascunhoDaLoja(loja: LojaPainel): RascunhoLoja {
  return {
    dados: textosDosDados(loja),
    regras: textosDasRegras(loja),
    prazo: { [CAMPO_PRAZO]: String(loja.prazoAceiteMinutos) },
    faixas: {
      [CAMPO_AMARELO]: String(loja.faixasAceite.percentualAmarelo),
      [CAMPO_VERMELHO]: String(loja.faixasAceite.percentualVermelho),
    },
    horarios: loja.horarios,
  };
}

/** Do que foi digitado para a entrada da rota: sem espaço nas pontas, só dígitos, UF maiúscula, complemento vazio é nulo. */
export function entradaDosDados(dados: RascunhoLoja['dados']) {
  const texto = (campo: string) => dados[campo].trim();
  return {
    nome: texto('nome'),
    telefone: somenteDigitos(dados.telefone),
    endereco: {
      cep: somenteDigitos(dados['endereco.cep']),
      logradouro: texto('endereco.logradouro'),
      numero: texto('endereco.numero'),
      complemento: texto('endereco.complemento') || null,
      bairro: texto('endereco.bairro'),
      cidade: texto('endereco.cidade'),
      uf: texto('endereco.uf').toUpperCase(),
    },
  };
}

/** A aba de cada campo, pelo começo do nome; os demais são das regras e do aceite do pedido. */
const ABAS_POR_PREFIXO: readonly (readonly [string, AbaLoja])[] = [
  ['nome', 'dados'],
  ['telefone', 'dados'],
  ['horarios', 'funcionamento'],
  ['endereco.', 'endereco'],
  ['pontoLoja', 'endereco'],
];

/** A aba em que o campo aparece. */
export function abaDoCampo(campo: string): AbaLoja {
  const achada = ABAS_POR_PREFIXO.find(([prefixo]) => campo.startsWith(prefixo));
  return achada === undefined ? 'pedidos' : achada[1];
}

/** Os campos digitados que diferem da loja salva; o horário conta como um campo só. */
function camposMudados(rascunho: RascunhoLoja, salvo: RascunhoLoja): Record<ParteLoja, readonly string[]> {
  const diferentes = (parte: Exclude<ParteLoja, 'horarios'>) => {
    const atuais = Object.entries(rascunho[parte]);
    const gravados: Readonly<Record<string, string>> = salvo[parte];
    return atuais.filter(([campo, valor]) => valor !== gravados[campo]).map(([campo]) => campo);
  };
  return {
    dados: diferentes('dados'),
    regras: diferentes('regras'),
    prazo: diferentes('prazo'),
    faixas: diferentes('faixas'),
    horarios: JSON.stringify(rascunho.horarios) === JSON.stringify(salvo.horarios) ? [] : ['horarios'],
  };
}

export interface MudancasLoja {
  /** As partes a enviar, na ordem das abas. */
  readonly partes: readonly ParteLoja[];
  readonly abas: ReadonlySet<AbaLoja>;
}

/** O que mudou na tela. O pino conferido em outro lugar também é uma mudança dos dados (p12). */
export function mudancasDaLoja(rascunho: RascunhoLoja, loja: LojaPainel, pontoMudou: boolean): MudancasLoja {
  const digitados = camposMudados(rascunho, rascunhoDaLoja(loja));
  const mudados = { ...digitados, dados: pontoMudou ? [...digitados.dados, 'pontoLoja'] : digitados.dados };
  return {
    partes: PARTES_LOJA.filter((parte) => mudados[parte].length > 0),
    abas: new Set(PARTES_LOJA.flatMap((parte) => mudados[parte]).map(abaDoCampo)),
  };
}

const CAMPOS_GRAVADOS: Readonly<Record<ParteLoja, readonly (keyof LojaPainel)[]>> = {
  dados: ['nome', 'telefone', 'endereco', 'pontoLoja'],
  regras: ['pedidoMinimo', 'tempoEstimadoEntregaMinutos', 'tempoEstimadoRetiradaMinutos'],
  prazo: ['prazoAceiteMinutos'],
  faixas: ['faixasAceite'],
  horarios: ['horarios'],
};

/** Uma parte que a API gravou, com a loja que ela devolveu. */
export interface ParteSalva {
  readonly parte: ParteLoja;
  readonly loja: LojaPainel;
}

/**
 * A loja da tela com as partes gravadas. De cada resposta só vale a parte que ela gravou: as rotas são chamadas ao
 * mesmo tempo, e a loja inteira de uma pode ter sido lida antes de a outra gravar.
 */
export function comPartesSalvas(loja: LojaPainel, salvas: readonly ParteSalva[]): LojaPainel {
  const novos = salvas.flatMap((salva) => CAMPOS_GRAVADOS[salva.parte].map((campo) => [campo, salva.loja[campo]] as const));
  return { ...loja, ...(Object.fromEntries(novos) as Partial<LojaPainel>) };
}

/** O rascunho com as partes salvas como a API as devolveu; o que foi mudado depois do envio continua como está. */
export function rascunhoDepoisDeSalvar(atual: RascunhoLoja, enviado: RascunhoLoja, loja: LojaPainel, partes: readonly ParteLoja[]): RascunhoLoja {
  const salvo = rascunhoDaLoja(loja);
  const trocadas = partes.filter((parte) => atual[parte] === enviado[parte]).map((parte) => [parte, salvo[parte]] as const);
  return { ...atual, ...(Object.fromEntries(trocadas) as Partial<RascunhoLoja>) };
}
