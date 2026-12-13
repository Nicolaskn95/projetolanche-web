import { useRef, useState } from 'react';

import { cepSchema, type EnderecoEntrega } from '@/contratos';
import { temCodigo } from '@/servicos/api/erro-api';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';
import { somenteDigitos } from '@/utilitarios/formatar-contato';

import { buscarEndereco } from './buscar-endereco';
import {
  aplicarBusca,
  aplicarRecarga,
  comEnderecoGuardado,
  estadoInicial,
  paraOutroEndereco,
  type CamposEndereco,
  type EstadoEntrega,
  type ResultadoBusca,
  type TipoEntrega,
} from './entrega';

/** Dígitos do CEP; o resto do que for colado é ignorado. */
const DIGITOS_CEP = 8;

/** O servidor diz que a loja trocou o modo de calcular a entrega (MODO_ENTREGA_DIFERENTE, S6-14). */
export function avisarModoDiferente(erro: unknown, aoModoDiferente: () => void) {
  if (temCodigo(erro, 'MODO_ENTREGA_DIFERENTE')) {
    aoModoDiferente();
  }
}

/**
 * A entrega do checkout (RF05, RF16): o tipo, o endereço lembrado ou digitado e a busca do CEP.
 * Só a resposta da última busca vale: uma resposta atrasada de um CEP que o cliente já trocou
 * é descartada. `aoModoDiferente` roda quando o servidor diz que a loja trocou o modo de calcular
 * a entrega (MODO_ENTREGA_DIFERENTE, S6-14); `recarregarTaxa` consulta de novo o mesmo CEP, sem
 * apagar o que está na tela, para o resumo ficar com a taxa de agora (seção 5.6, p23).
 */
export function useEntrega(slug: string, enderecos: readonly EnderecoEntrega[], aoModoDiferente: () => void) {
  const [estado, setEstado] = useState(() => estadoInicial(enderecos.length));
  const ultimaBusca = useRef<object | null>(null);

  function buscar(cep: string, aplicar: (atual: EstadoEntrega, resultado: ResultadoBusca) => EstadoEntrega) {
    const estaBusca = {};
    ultimaBusca.current = estaBusca;
    const seForAUltima = (mudar: (atual: EstadoEntrega) => EstadoEntrega) => {
      if (ultimaBusca.current === estaBusca) {
        setEstado(mudar);
      }
    };
    buscarEndereco(slug, cep).then(
      (resultado) => seForAUltima((atual) => aplicar(atual, resultado)),
      (erro: unknown) => {
        seForAUltima((atual) => ({ ...atual, busca: { etapa: 'falha', mensagem: mensagemDoErro(erro) } }));
        avisarModoDiferente(erro, aoModoDiferente);
      },
    );
  }

  function buscarDoZero(cep: string, guardado: EnderecoEntrega | null) {
    buscar(cep, (atual, resultado) => aplicarBusca(atual, resultado, guardado));
  }

  function guardadoDa(origem: EstadoEntrega['origem']): EnderecoEntrega | null {
    return typeof origem === 'number' ? enderecos[origem] : null;
  }

  return {
    estado,
    escolherTipo: (tipo: TipoEntrega | null) => setEstado((atual) => ({ ...atual, tipo })),
    escolherOrigem(origem: number | 'outro') {
      const guardado = guardadoDa(origem);
      if (guardado === null) {
        ultimaBusca.current = null;
        setEstado(paraOutroEndereco);
        return;
      }
      setEstado((atual) => comEnderecoGuardado(atual, guardado, Number(origem)));
      buscarDoZero(guardado.cep, guardado);
    },
    digitarCep(texto: string) {
      const cep = somenteDigitos(texto).slice(0, DIGITOS_CEP);
      const completo = cepSchema.safeParse(cep).success;
      ultimaBusca.current = null;
      // A rua do CEP anterior sai: ela é de outro lugar (R6-14).
      setEstado((atual) => ({
        ...atual,
        origem: 'outro',
        cep,
        campos: { ...atual.campos, logradouro: '' },
        busca: { etapa: completo ? 'buscando' : 'sem_cep' },
      }));
      if (completo) {
        buscarDoZero(cep, null);
      }
    },
    mudarCampo: (nome: keyof CamposEndereco, valor: string) =>
      setEstado((atual) => ({ ...atual, campos: { ...atual.campos, [nome]: valor } })),
    escolherBairro: (bairroId: string) =>
      setEstado((atual) =>
        atual.busca.etapa === 'escolher_bairro'
          ? { ...atual, busca: { ...atual.busca, bairroId: bairroId === '' ? null : bairroId } }
          : atual,
      ),
    tentarDeNovo() {
      setEstado((atual) => ({ ...atual, busca: { etapa: 'buscando' } }));
      buscarDoZero(estado.cep, guardadoDa(estado.origem));
    },
    recarregarTaxa: () => buscar(estado.cep, aplicarRecarga),
  };
}

export type Entrega = ReturnType<typeof useEntrega>;
