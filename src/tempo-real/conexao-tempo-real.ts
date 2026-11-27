/*
 * Tempo real (seção 3.8 do front-end, seção 11.12): o cliente Socket.io atrás de uma interface
 * pequena, para as telas e os testes não dependerem da biblioteca, e a regra comum aos dois
 * canais. Os eventos só adiantam a tela; a fonte da verdade é a rota HTTP, relida a cada connect.
 */
import { io } from 'socket.io-client';
import type { z, ZodType } from 'zod';

import { CAMINHO_TEMPO_REAL, type DefinicaoCanalTempoReal, type DefinicaoEventoTempoReal } from '@/contratos';
import { obterUrlBaseApi } from '@/servicos/api/cliente-http';

/** Uma conexão com um canal, do jeito que as telas a usam. */
export interface ConexaoTempoReal {
  /** A cada conexão aceita pelo servidor: a primeira e cada reconexão. */
  aoConectar(ouvinte: () => void): void;
  /** A cada evento com este nome; a carga chega como veio, ainda sem validar. */
  aoReceber(nome: string, ouvinte: (carga: unknown) => void): void;
  /** O servidor encerrou a conexão (ex: o token de acesso venceu); ela não volta sozinha. */
  aoSerDesconectadaPeloServidor(ouvinte: () => void): void;
  conectar(): void;
  desconectar(): void;
}

/** O motivo que o Socket.io dá quando foi o servidor que desconectou. */
const DESCONECTADO_PELO_SERVIDOR = 'io server disconnect';

/**
 * Cria a conexão com o canal, ainda sem conectar. `lerAutenticacao` é chamada a cada handshake,
 * para uma reconexão levar o valor de agora (seção 11.12). Nunca leva `tenantId` (RNF08).
 */
export function abrirCanal(canal: DefinicaoCanalTempoReal, lerAutenticacao: () => object): ConexaoTempoReal {
  const socket = io(`${obterUrlBaseApi()}${canal.namespace}`, {
    path: CAMINHO_TEMPO_REAL,
    autoConnect: false,
    auth: (devolver) => devolver(lerAutenticacao()),
  });
  return {
    aoConectar: (ouvinte) => socket.on('connect', ouvinte),
    aoReceber: (nome, ouvinte) => socket.on(nome, ouvinte),
    aoSerDesconectadaPeloServidor: (ouvinte) =>
      socket.on('disconnect', (motivo) => {
        if (motivo === DESCONECTADO_PELO_SERVIDOR) {
          ouvinte();
        }
      }),
    conectar: () => socket.connect(),
    desconectar: () => socket.disconnect(),
  };
}

/** Um evento do contrato e o que fazer com a carga dele, já validada. */
export interface OuvinteEvento {
  readonly evento: DefinicaoEventoTempoReal;
  readonly aoReceber: (carga: unknown) => void;
}

/** Liga o evento ao ouvinte, com o tipo da carga tirado do esquema do contrato. */
export function ouvinte<E extends ZodType>(
  evento: DefinicaoEventoTempoReal & { readonly carga: E },
  aoReceber: (carga: z.output<E>) => void,
): OuvinteEvento {
  return { evento, aoReceber: aoReceber as (carga: unknown) => void };
}

/**
 * Liga o ouvinte ao evento validando a carga pelo esquema do contrato; carga fora do formato
 * é descartada e dispara `aoFalhar` (seção 11.12).
 */
export function ouvirEventoValidado(
  conexao: ConexaoTempoReal,
  evento: DefinicaoEventoTempoReal,
  aoReceber: (carga: unknown) => void,
  aoFalhar: () => void,
) {
  conexao.aoReceber(evento.nome, (carga) => {
    const resultado = evento.carga.safeParse(carga);
    if (resultado.success) {
      aoReceber(resultado.data);
    } else {
      aoFalhar();
    }
  });
}

/**
 * A regra da seção 11.12 para os dois canais: a cada connect, `reler` pela rota; cada carga é
 * validada pelo esquema do evento antes de chegar ao ouvinte, e a que está fora do contrato é
 * descartada e provoca a releitura. Conecta no fim, com tudo ligado.
 */
export function acompanharCanal(conexao: ConexaoTempoReal, reler: () => void, ouvintes: readonly OuvinteEvento[]) {
  conexao.aoConectar(reler);
  for (const { evento, aoReceber } of ouvintes) {
    ouvirEventoValidado(conexao, evento, aoReceber, reler);
  }
  conexao.conectar();
}
