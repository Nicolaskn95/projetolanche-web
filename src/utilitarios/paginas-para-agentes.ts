/**
 * Páginas que `/llms.txt` e `/llms-full.txt` mostram aos agentes de IA. Lista explícita da
 * decisão do dono (contratos/decisoes/affordances-md.md): fora dela ficam o painel interno, o
 * `/admin`, recuperar e redefinir senha e os cardápios das lojas (sem índice de lojas; cada
 * cardápio continua em markdown pela própria URL).
 */
export const PAGINAS_PARA_AGENTES: readonly string[] = ['/', '/painel/cadastro', '/painel/entrar'];
