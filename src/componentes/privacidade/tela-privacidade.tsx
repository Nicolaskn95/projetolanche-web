import { Fragment } from 'react';

import { CabecalhoComVolta } from '@/componentes/cardapio/cabecalho-com-volta';
import { TEXTO_POLITICA_PRIVACIDADE } from '@/contratos/comum/politica-privacidade';
import {
  type BlocoPolitica,
  DATA_ATUALIZACAO_POLITICA,
  interpretarPolitica,
  preencherPolitica,
  type TrechoTexto,
} from '@/utilitarios/politica-privacidade';

function Trechos({ texto }: { readonly texto: readonly TrechoTexto[] }) {
  return texto.map((trecho, indice) =>
    trecho.negrito ? <strong key={indice}>{trecho.texto}</strong> : <Fragment key={indice}>{trecho.texto}</Fragment>,
  );
}

function Tabela({ bloco }: { readonly bloco: Extract<BlocoPolitica, { tipo: 'tabela' }> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-96 border-collapse text-left text-sm">
        <thead>
          <tr>
            {bloco.cabecalho.map((celula, indice) => (
              <th key={indice} scope="col" className="border-b border-borda px-3 py-2 font-semibold">
                <Trechos texto={celula} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bloco.linhas.map((linha, indiceLinha) => (
            <tr key={indiceLinha}>
              {linha.map((celula, indice) => (
                <td key={indice} className="border-b border-borda px-3 py-2 align-top">
                  <Trechos texto={celula} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Bloco({ bloco }: { readonly bloco: BlocoPolitica }) {
  if (bloco.tipo === 'titulo') {
    return bloco.nivel === 2 ? null : (
      <h3 className="mt-4 font-titulo text-xl font-bold">
        <Trechos texto={bloco.texto} />
      </h3>
    );
  }
  if (bloco.tipo === 'lista') {
    return (
      <ul className="list-disc space-y-1 pl-6">
        {bloco.itens.map((item, indice) => (
          <li key={indice}>
            <Trechos texto={item} />
          </li>
        ))}
      </ul>
    );
  }
  if (bloco.tipo === 'tabela') return <Tabela bloco={bloco} />;
  return (
    <p>
      <Trechos texto={bloco.texto} />
    </p>
  );
}

/**
 * A política de privacidade da plataforma (RNF09, E7-4 a) com a loja como controladora. O
 * título da página (h1) vem do cabeçalho; o `##` do texto, que repete o título, não é mostrado.
 */
export function TelaPrivacidade({ loja }: { readonly loja: { readonly nome: string; readonly slug: string; readonly telefone: string | null } }) {
  const blocos = interpretarPolitica(preencherPolitica(TEXTO_POLITICA_PRIVACIDADE, loja));
  return (
    <>
      <CabecalhoComVolta slug={loja.slug} titulo="Política de privacidade" nomeLoja={loja.nome} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 pt-8 pb-16 leading-relaxed">
        <p className="text-sm text-texto-suave">Última atualização: {DATA_ATUALIZACAO_POLITICA}</p>
        {blocos.map((bloco, indice) => (
          <Bloco key={indice} bloco={bloco} />
        ))}
      </main>
    </>
  );
}
