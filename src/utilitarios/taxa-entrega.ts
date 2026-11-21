import { formatarCentavos } from './dinheiro';

/** A taxa de entrega para ler: o valor, ou o texto de grátis quando é zero (RF11: "podendo ser zero"). */
export function textoDaTaxa(taxa: number, gratis = 'Grátis'): string {
  return taxa === 0 ? gratis : formatarCentavos(taxa);
}
