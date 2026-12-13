'use client';

import { type ReactNode, useRef, useState } from 'react';

import type { SalvarZonaEntregaEntrada, ZonaEntrega } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoCep, CampoDinheiro } from '@/componentes/base/campo-mascarado';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { useLugarDaZona } from '@/ganchos/use-lugar-da-zona';
import { useSessao } from '@/sessao/provedor-sessao';
import { entradaDaZona, esquemaFormularioZona, esquemaZonaPeloCep, textosDaZona } from '@/utilitarios/zonas-entrega';

/** Os campos, na ordem da tela (o foco vai para o primeiro com erro). */
const CAMPOS = ['cep', 'cidade', 'bairro', 'taxa'] as const;

interface PropriedadesFormularioZona {
  /** Nome do formulário para o leitor de tela (ex: "Novo bairro", "Editar Centro, São Paulo"). */
  readonly nome: string;
  readonly rotuloBotao: string;
  /** A zona que o formulário edita; sem ela, os campos começam vazios. */
  readonly zona?: ZonaEntrega;
  /** Recebe o foco ao aparecer: o CEP depois de criar um bairro, a taxa ao abrir a edição. */
  readonly focarAoAbrir: boolean;
  /** Chama a rota que grava a zona, com o token da sessão. */
  readonly salvar: (tokenAcesso: string, entrada: SalvarZonaEntregaEntrada) => Promise<ZonaEntrega>;
  readonly aoConcluir: (zona: ZonaEntrega) => void;
  /** Ao lado do botão de salvar (ex: "Cancelar"). */
  readonly children?: ReactNode;
}

/**
 * Cidade, bairro e taxa de uma zona de entrega (RF11), para criar ou editar. A cidade e o bairro
 * vêm do CEP, para não haver erro de digitação (R6-13), e só se digitam quando a consulta não os
 * traz. A taxa é
 * digitada em reais e vai em centavos; obrigatória: zero é entrega grátis. Valida pelo
 * contrato antes de enviar e mostra cada erro da API no seu campo (a zona duplicada, no
 * bairro). Depois de salvar ele continua travado: quem o usa o tira da tela ou o troca.
 */
export function FormularioZona({
  nome,
  rotuloBotao,
  zona,
  focarAoAbrir,
  salvar,
  aoConcluir,
  children,
}: PropriedadesFormularioZona) {
  const { chamarAutenticado } = useSessao();
  const [inicial] = useState(() => textosDaZona(zona));
  const formulario = useRef<HTMLFormElement>(null);
  const [taxa, setTaxa] = useState(inicial.taxa);
  const lugar = useLugarDaZona(inicial, formulario);
  const { erros, enviando, aoEnviar, limparAvisos } = useEnvioFormulario({
    esquema: lugar.digitaBairro ? esquemaFormularioZona : esquemaZonaPeloCep,
    campos: CAMPOS,
    montarEntrada: entradaDaZona,
    enviar: (entrada) => chamarAutenticado((token) => salvar(token, entrada)),
    aoConcluir,
  });

  /** Mexer num campo tira os erros antigos. */
  function aoMexer<A extends unknown[]>(mudar: (...args: A) => void) {
    return (...args: A) => {
      limparAvisos();
      mudar(...args);
    };
  }
  const digitar = aoMexer(lugar.digitar);
  const nova = zona === undefined;

  return (
    <form
      ref={formulario}
      noValidate
      aria-label={nome}
      onSubmit={(evento) => void aoEnviar(evento)}
      className="@container flex flex-col gap-4"
    >
      <AvisoErro mensagem={erros.geral} />
      <div className="grid gap-4 @xl:grid-cols-2 @xl:items-start">
        <CampoCep
          rotulo="CEP"
          nome="cep"
          dica={nova ? 'De qualquer rua do bairro.' : 'Só para trocar o bairro.'}
          autoComplete="off"
          autoFocus={focarAoAbrir && nova}
          valor={lugar.cep}
          aoMudar={aoMexer(lugar.mudarCep)}
          erro={erros.campos.cep}
        />
        <p aria-live="polite" className="text-sm text-texto-suave empty:hidden @xl:order-last @xl:col-span-2">
          {lugar.aviso}
        </p>
        <CampoTexto
          rotulo="Cidade"
          nome="cidade"
          required
          maxLength={80}
          autoComplete="off"
          travado={!lugar.digitaCidade}
          value={lugar.cidade}
          onChange={(evento) => digitar('cidade', evento.target.value)}
          erro={erros.campos.cidade}
        />
        <CampoTexto
          rotulo="Bairro"
          nome="bairro"
          required
          maxLength={80}
          autoComplete="off"
          travado={!lugar.digitaBairro}
          value={lugar.bairro}
          onChange={(evento) => digitar('bairro', evento.target.value)}
          erro={erros.campos.bairro}
        />
        <CampoDinheiro
          rotulo="Taxa de entrega"
          nome="taxa"
          required
          dica="Zero é entrega grátis."
          autoFocus={focarAoAbrir && !nova}
          valor={taxa}
          aoMudar={aoMexer(setTaxa)}
          erro={erros.campos.taxa}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Botao type="submit" textoCarregando={enviando ? 'Salvando…' : undefined} className="min-h-12">
          {rotuloBotao}
        </Botao>
        {children}
      </div>
    </form>
  );
}
