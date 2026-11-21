'use client';

import { type ReactNode, useState } from 'react';

import { type SalvarZonaEntregaEntrada, salvarZonaEntregaEntradaSchema, type ZonaEntrega } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { useSessao } from '@/sessao/provedor-sessao';
import { limparTextoReais } from '@/utilitarios/dinheiro';
import { entradaDaZona, textosDaZona } from '@/utilitarios/zonas-entrega';

/** Os campos, na ordem da tela (o foco vai para o primeiro com erro). */
const CAMPOS = ['cidade', 'bairro', 'taxa'] as const;

interface PropriedadesFormularioZona {
  /** Nome do formulário para o leitor de tela (ex: "Novo bairro", "Editar Centro, São Paulo"). */
  readonly nome: string;
  readonly rotuloBotao: string;
  /** A zona que o formulário edita; sem ela, os campos começam vazios. */
  readonly zona?: ZonaEntrega;
  /** O primeiro campo recebe o foco ao aparecer (ao abrir a edição, ou depois de criar uma). */
  readonly focarAoAbrir: boolean;
  /** Chama a rota que grava a zona, com o token da sessão. */
  readonly salvar: (tokenAcesso: string, entrada: SalvarZonaEntregaEntrada) => Promise<ZonaEntrega>;
  readonly aoConcluir: (zona: ZonaEntrega) => void;
  /** Ao lado do botão de salvar (ex: "Cancelar"). */
  readonly children?: ReactNode;
}

/**
 * Cidade, bairro e taxa de uma zona de entrega (RF11), para criar ou editar. A taxa é
 * digitada em reais e vai em centavos; zero, ou em branco, é entrega grátis. Valida pelo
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
  const [taxa, setTaxa] = useState(inicial.taxa);
  const { erros, enviando, aoEnviar, limparAvisos } = useEnvioFormulario({
    esquema: salvarZonaEntregaEntradaSchema,
    campos: CAMPOS,
    montarEntrada: entradaDaZona,
    enviar: (entrada) => chamarAutenticado((token) => salvar(token, entrada)),
    aoConcluir,
  });

  return (
    <form
      noValidate
      aria-label={nome}
      onSubmit={(evento) => void aoEnviar(evento)}
      className="@container flex flex-col gap-4"
    >
      <AvisoErro mensagem={erros.geral} />
      <div className="grid gap-4 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_9rem] @xl:items-start">
        <CampoTexto
          rotulo="Cidade"
          nome="cidade"
          required
          maxLength={80}
          autoComplete="off"
          defaultValue={inicial.cidade}
          autoFocus={focarAoAbrir}
          erro={erros.campos.cidade}
        />
        <CampoTexto
          rotulo="Bairro"
          nome="bairro"
          required
          maxLength={80}
          autoComplete="off"
          defaultValue={inicial.bairro}
          erro={erros.campos.bairro}
        />
        <CampoTexto
          rotulo="Taxa de entrega"
          nome="taxa"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          dica="Em reais. Zero é entrega grátis."
          value={taxa}
          onChange={(evento) => {
            limparAvisos();
            setTaxa(limparTextoReais(evento.target.value));
          }}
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
