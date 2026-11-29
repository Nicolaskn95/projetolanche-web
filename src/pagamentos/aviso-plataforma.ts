import { type ConexaoProvedorPix, type ConfiguracaoPixPlataforma, ROTULOS_PROVEDOR_PIX } from '@/contratos';

/**
 * Os avisos de `/painel/pagamentos` que vêm da definição da plataforma (seção 1.1, E6-11 (a), seção
 * 11.40): PIX desligado, e loja conectada a um provedor diferente do da plataforma (aí a loja fica sem
 * PIX no checkout até conectar no provedor novo).
 */
export function avisosDaPlataforma(conexao: ConexaoProvedorPix, plataforma: ConfiguracaoPixPlataforma): string[] {
  const avisos: string[] = [];
  if (!plataforma.ativo) {
    avisos.push('PIX desativado pela plataforma.');
  }
  if (conexao.situacao === 'conectado' && conexao.provedor !== plataforma.provedor) {
    const dela = ROTULOS_PROVEDOR_PIX[conexao.provedor!];
    const nova = ROTULOS_PROVEDOR_PIX[plataforma.provedor];
    avisos.push(
      `Sua conta está conectada ao ${dela}, mas a plataforma usa o ${nova}. Conecte sua conta no ${nova} para voltar a receber PIX.`,
    );
  }
  return avisos;
}
