import { CampoDinheiro } from '@/componentes/base/campo-mascarado';
import { CampoTexto } from '@/componentes/base/campo-texto';
import type { EdicaoLoja } from '@/ganchos/use-edicao-loja';
import { somenteDigitos } from '@/utilitarios/formatar-contato';
import type { TextosRegrasPedido } from '@/utilitarios/regras-pedido';

import { CartaoSecao } from './cartao-secao';

type CampoRegra = keyof TextosRegrasPedido;

interface DefinicaoCampoRegra {
  readonly nome: CampoRegra;
  readonly rotulo: string;
  readonly dica: string;
  readonly inputMode: 'decimal' | 'numeric';
  readonly placeholder: string;
  /** Reduz o que foi digitado ao que o campo aceita. */
  readonly limpar: (digitado: string) => string;
  /** Largura na grade de 2 colunas, a partir da tela pequena. */
  readonly className?: string;
}

const DICA_TEMPO = 'Em minutos, de 1 a 240. Deixe em branco para não informar.';

/** Os campos, na ordem da tela (o foco vai para o primeiro com erro). */
const DEFINICAO_CAMPOS: readonly DefinicaoCampoRegra[] = [
  {
    nome: 'tempoEstimadoEntregaMinutos',
    rotulo: 'Tempo estimado de entrega',
    dica: DICA_TEMPO,
    inputMode: 'numeric',
    placeholder: 'Não informado',
    limpar: somenteDigitos,
  },
  {
    nome: 'tempoEstimadoRetiradaMinutos',
    rotulo: 'Tempo estimado de retirada',
    dica: DICA_TEMPO,
    inputMode: 'numeric',
    placeholder: 'Não informado',
    limpar: somenteDigitos,
  },
];

/**
 * Pedido mínimo e tempos estimados de entrega e de retirada (RF25), mostrados ao cliente no cardápio e no checkout.
 * O mínimo é digitado em reais e enviado em centavos; tempo em branco vai como `null`.
 */
export function CartaoRegrasPedido({ edicao }: { readonly edicao: EdicaoLoja }) {
  const { rascunho: { regras }, erros } = edicao;
  const mudar = (nome: CampoRegra, texto: string) => edicao.mudar('regras', (atuais) => ({ ...atuais, [nome]: texto }));
  return (
    <CartaoSecao titulo="Regras de pedido" descricao="O cliente vê o mínimo e os tempos no cardápio e na hora de finalizar o pedido.">
      <div className="grid gap-5 sm:grid-cols-2">
        <CampoDinheiro
          rotulo="Pedido mínimo para entrega"
          nome="pedidoMinimo"
          dica="Sobre o valor dos itens, sem a taxa. A retirada não tem mínimo. Zero deixa a entrega sem mínimo."
          className="sm:col-span-2"
          valor={regras.pedidoMinimo}
          aoMudar={(texto) => mudar('pedidoMinimo', texto)}
          erro={erros.pedidoMinimo}
        />
        {DEFINICAO_CAMPOS.map(({ nome, limpar, ...campo }) => (
          <CampoTexto
            key={nome}
            nome={nome}
            autoComplete="off"
            {...campo}
            value={regras[nome]}
            onChange={(evento) => mudar(nome, limpar(evento.target.value))}
            erro={erros[nome]}
          />
        ))}
      </div>
    </CartaoSecao>
  );
}
