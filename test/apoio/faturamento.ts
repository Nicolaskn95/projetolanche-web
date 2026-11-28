import type { FaturamentoMes } from '@/contratos';

const zeros = {
  faturamento: 0,
  taxasEntrega: 0,
  quantidadePedidos: 0,
  ticketMedio: 0,
};

/** Dias de um mês de 30 dias (novembro) no formato de `faturamentoDiaSchema`; os informados trocam os zeros. */
function diasDeNovembro(com: Record<number, Partial<typeof zeros>>) {
  return Array.from({ length: 30 }, (_, i) => ({
    dia: `2026-11-${String(i + 1).padStart(2, '0')}`,
    ...zeros,
    ...com[i + 1],
  }));
}

export const faturamentoNovembro: FaturamentoMes = {
  mes: '2026-11',
  totalMes: {
    faturamento: 150050,
    taxasEntrega: 4000,
    quantidadePedidos: 12,
    ticketMedio: 12504,
  },
  dias: diasDeNovembro({
    5: {
      faturamento: 90025,
      taxasEntrega: 2000,
      quantidadePedidos: 7,
      ticketMedio: 12860,
    },
    21: {
      faturamento: 60025,
      taxasEntrega: 2000,
      quantidadePedidos: 5,
      ticketMedio: 12005,
    },
  }),
};

export const faturamentoOutubroSemPedidos: FaturamentoMes = {
  mes: '2026-10',
  totalMes: zeros,
  dias: Array.from({ length: 31 }, (_, i) => ({
    dia: `2026-10-${String(i + 1).padStart(2, '0')}`,
    ...zeros,
  })),
};
