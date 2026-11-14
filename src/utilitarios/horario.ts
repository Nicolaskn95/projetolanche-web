import { DIAS_SEMANA, type DiaSemana, type FaixaHorario, type HorariosSemana } from '@/contratos';

/** Nome de cada dia como aparece na tela. */
export const NOMES_DIAS: Readonly<Record<DiaSemana, string>> = {
  domingo: 'Domingo',
  segunda: 'Segunda',
  terca: 'Terça',
  quarta: 'Quarta',
  quinta: 'Quinta',
  sexta: 'Sexta',
  sabado: 'Sábado',
};

/** O dia depois deste; depois do sábado vem o domingo. */
export function diaSeguinte(dia: DiaSemana): DiaSemana {
  return DIAS_SEMANA[(DIAS_SEMANA.indexOf(dia) + 1) % DIAS_SEMANA.length];
}

/** Sábado e domingo são masculinos: "no sábado", "na sexta". */
const DIAS_MASCULINOS: ReadonlySet<DiaSemana> = new Set(['sabado', 'domingo']);

/** O dia em minúsculas com a preposição certa, para usar no meio de uma frase. */
export function comPreposicao(dia: DiaSemana): string {
  return `${DIAS_MASCULINOS.has(dia) ? 'no' : 'na'} ${NOMES_DIAS[dia].toLowerCase()}`;
}

/**
 * A faixa fecha no dia seguinte quando o fechamento vem antes da abertura (seção 11.4 do
 * ARQUITETURA.md). Hora em branco ainda não diz nada. `HH:mm` se compara como texto.
 */
export function atravessaMeiaNoite({ abertura, fechamento }: FaixaHorario): boolean {
  return abertura !== '' && fechamento !== '' && fechamento < abertura;
}

/** A semana com os sete dias e nenhuma faixa: a loja não abre. */
export function semanaFechada(): HorariosSemana {
  return { domingo: [], segunda: [], terca: [], quarta: [], quinta: [], sexta: [], sabado: [] };
}

/** Caminho da faixa na entrada da rota, que é também o `campo` dos erros da API. */
export function chaveFaixa(dia: DiaSemana, indice: number): string {
  return `horarios.${dia}.${indice}`;
}

/** Os caminhos que podem ter erro, na ordem da tela (o foco vai para o primeiro). */
export function camposDosHorarios(horarios: HorariosSemana): string[] {
  return DIAS_SEMANA.flatMap((dia) => [
    `horarios.${dia}`,
    ...horarios[dia].flatMap((_faixa, indice) => {
      const chave = chaveFaixa(dia, indice);
      return [chave, `${chave}.abertura`, `${chave}.fechamento`];
    }),
  ]);
}
