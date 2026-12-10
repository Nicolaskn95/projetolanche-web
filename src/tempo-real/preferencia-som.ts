const CHAVE = 'projetolanche:painel:som';

/**
 * O que o aparelho lembra do alerta sonoro (R4-3, R4-11, S4-14): se o lojista já escolheu entre
 * "Ativar som" e "Agora não", e se deixou o som ligado.
 */
export interface PreferenciaSom {
  readonly escolhido: boolean;
  readonly ligado: boolean;
}

const SEM_ESCOLHA: PreferenciaSom = { escolhido: false, ligado: false };

/** Um registro `null` estoura aqui e cai no `catch` de quem lê: vale como sem escolha. */
function emFormaDePreferencia(valor: unknown): valor is PreferenciaSom {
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
    return emFormaDePreferencia(valor) ? { escolhido: valor.escolhido, ligado: valor.ligado } : SEM_ESCOLHA;
  } catch {
    return SEM_ESCOLHA;
  }
}

/** Guarda a escolha no aparelho (nenhum dado pessoal); sem armazenamento, vale só até recarregar. */
export function guardarPreferenciaSom({ escolhido, ligado }: PreferenciaSom): void {
  const registro = JSON.stringify({ escolhido, ligado });
  try {
    localStorage.setItem(CHAVE, registro);
  } catch {
    // O som segue funcionando, só não fica lembrado.
  }
}
