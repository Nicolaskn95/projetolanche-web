/** Ícones próprios (traço de 24 px) dos destinos do painel, por endereço; sem biblioteca de ícones. */
const TRACADOS: Readonly<Record<string, string>> = {
  '/painel': 'M3 11l9-8 9 8M5 9.5V21h14V9.5M10 21v-6h4v6',
  '/painel/pedidos': 'M9 4h6l1 2h3v15H5V6h3zM9 12h6M9 16h4',
  '/painel/cardapio': 'M6 3v8a2 2 0 002 2v8M10 3v8M18 21V3c-2 2-3 5-3 8h3M8 3v8',
  '/painel/loja': 'M3 9l1.5-5h15L21 9M3 9a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0M5 12v9h14v-9',
  '/painel/entrega': 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
  '/painel/pagamentos': 'M3 6h18v12H3zM3 10h18M7 15h3',
  '/painel/entregadores': 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  '/painel/cupons': 'M3 9V6h18v3a3 3 0 000 6v3H3v-3a3 3 0 000-6zM14 6v12',
  '/painel/clientes': 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20a7 7 0 0114 0M16 4.5a3.5 3.5 0 010 6.5M18 14a7 7 0 013 6',
  '/painel/whatsapp': 'M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-3.800-1zM9 9c0 3 3 6 6 6l1-2-2-1-1 1c-1-.5-2-1.500-2.500-2.500l1-1-1-2z',
  '/painel/assinatura': 'M12 3l2.600 5.600 6.100.7-4.500 4.200 1.200 6L12 16.500 6.600 19.500l1.200-6L3.300 9.300l6.100-.7z',
  '/painel/aparencia': 'M12 3a9 9 0 100 18c1.500 0 2-1 1.500-2s0-2 1.500-2h2a4 4 0 004-4c0-5-4-10-9-10zM7.500 11h.01M10 7.500h.01M14.500 7.500h.01',
  '/painel/perfil': 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 12a3 3 0 100-6 3 3 0 000 6zM6 19c1-3 4-4 6-4s5 1 6 4',
  sino: 'M5.500 17.500c1-1.100 1.500-2.300 1.500-4.500V10a5 5 0 0110 0v3c0 2.200.500 3.400 1.500 4.500zM9.800 20.500a2.400 2.400 0 004.400 0M12 5V3.500',
  som: 'M4 9.500h3l4.500-3.500v12L7 14.500H4zM15 9.500a3.500 3.500 0 010 5M17.500 7a7 7 0 010 10',
  usuario: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.500 20.500c.8-3.500 3.800-5.500 7.500-5.500s6.700 2 7.500 5.500',
  sair: 'M10 4H5.500A1.500 1.500 0 004 5.500v13A1.500 1.500 0 005.500 20H10M15 8l4 4-4 4M19 12H9',
  'seta-baixo': 'M6 9l6 6 6-6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  fechar: 'M6 6l12 12M18 6L6 18',
  recolher: 'M15 6l-6 6 6 6',
  expandir: 'M9 6l6 6-6 6',
};

/** `espessura`: o traço; 1,75 nos ícones da barra de cima (R4-15), 1,8 nos da navegação. */
export function IconeNavegacao({ nome, className = 'size-6', espessura = 1.8 }: { readonly nome: string; readonly className?: string; readonly espessura?: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={espessura}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} shrink-0`}
    >
      <path d={TRACADOS[nome]} />
    </svg>
  );
}
