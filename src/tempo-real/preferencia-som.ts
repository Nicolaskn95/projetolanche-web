import { NOMES_DOS_SONS, type NomeSom } from './alerta-sonoro';

const CHAVE = 'projetolanche:painel:som';

/**
 * O que o aparelho lembra do alerta sonoro (R4-3, R4-11, S4-14): se o lojista já escolheu entre
 * "Ativar som" e "Agora não", se deixou o som ligado e qual dos três sons de pedido novo escolheu (R4-19, S4-21).
 */
export interface PreferenciaSom {
  readonly escolhido: boolean;
  readonly ligado: boolean;
  /** Qual dos três sons de pedido novo toca (R4-19). */
  readonly som: NomeSom;
}

const SEM_ESCOLHA: PreferenciaSom = { escolhido: false, ligado: false, som: 'bipe' };

function emNomeDeSom(valor: unknown): valor is NomeSom {
  return NOMES_DOS_SONS.some((nome) => nome === valor);
}

/** Um registro `null` estoura aqui e cai no `catch` de quem lê: vale como sem escolha. */
function emFormaDePreferencia(valor: unknown): valor is Omit<PreferenciaSom, 'som'> & { readonly som?: unknown } {
  const candidato = valor as Partial<Record<keyof PreferenciaSom, unknown>>;
  return typeof candidato.escolhido === 'boolean' && typeof candidato.ligado === 'boolean';
}

/** Lê a escolha lembrada; sem armazenamento, sem registro, com registro antigo ou estranho, vale "sem escolha". */
export function lerPreferenciaSom(): PreferenciaSom {
  try {
    const registro = localStorage.getItem(CHAVE);
    if (registro === null) {
      return SEM_ESCOLHA;
    }
    const valor: unknown = JSON.parse(registro);
    return emFormaDePreferencia(valor)
      ? { escolhido: valor.escolhido, ligado: valor.ligado, som: emNomeDeSom(valor.som) ? valor.som : 'bipe' }
      : SEM_ESCOLHA;
  } catch {
    return SEM_ESCOLHA;
  }
}

/** Guarda a escolha no aparelho (nenhum dado pessoal); sem armazenamento, vale só até recarregar. */
export function guardarPreferenciaSom({ escolhido, ligado, som }: PreferenciaSom): void {
  const registro = JSON.stringify({ escolhido, ligado, som });
  try {
    localStorage.setItem(CHAVE, registro);
  } catch {
    // O som segue funcionando, só não fica lembrado.
  }
}
