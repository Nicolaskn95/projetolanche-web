'use client';

import { type Entregador, type SalvarEntregadorEntrada, salvarEntregadorEntradaSchema } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { criarEntregador } from '@/servicos/entregadores.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { entradaDoEntregador } from '@/utilitarios/entregadores';

/** Os campos, na ordem da tela (o foco vai para o primeiro com erro). */
const CAMPOS = ['nome', 'whatsapp'] as const;

interface PropriedadesFormularioEntregador {
  /** O primeiro campo recebe o foco ao aparecer (depois de cadastrar um, para o próximo). */
  readonly focarAoAbrir: boolean;
  readonly aoConcluir: (entregador: Entregador) => void;
}

/**
 * Nome e WhatsApp de um entregador novo (RF28). Valida pelo contrato antes de enviar e mostra
 * cada erro da API no seu campo. Depois de salvar ele continua travado: quem o usa o troca por um vazio.
 */
export function FormularioEntregador({ focarAoAbrir, aoConcluir }: PropriedadesFormularioEntregador) {
  const { chamarAutenticado } = useSessao();
  const { erros, enviando, aoEnviar } = useEnvioFormulario<SalvarEntregadorEntrada, Entregador>({
    esquema: salvarEntregadorEntradaSchema,
    campos: CAMPOS,
    montarEntrada: entradaDoEntregador,
    enviar: (entrada) => chamarAutenticado((token) => criarEntregador(token, entrada)),
    aoConcluir,
  });

  return (
    <form
      noValidate
      aria-label="Novo entregador"
      onSubmit={(evento) => void aoEnviar(evento)}
      className="flex flex-col gap-4"
    >
      <AvisoErro mensagem={erros.geral} />
      <CampoTexto
        rotulo="Nome"
        nome="nome"
        required
        maxLength={80}
        autoComplete="off"
        autoFocus={focarAoAbrir}
        erro={erros.campos.nome}
      />
      <CampoTexto
        rotulo="WhatsApp"
        nome="whatsapp"
        required
        type="tel"
        inputMode="tel"
        autoComplete="off"
        placeholder="(11) 98765-4321"
        dica="Com DDD. É para este número que vai a mensagem do despacho."
        erro={erros.campos.whatsapp}
      />
      <Botao type="submit" textoCarregando={enviando ? 'Salvando…' : undefined} className="min-h-12 self-start">
        Cadastrar entregador
      </Botao>
    </form>
  );
}
