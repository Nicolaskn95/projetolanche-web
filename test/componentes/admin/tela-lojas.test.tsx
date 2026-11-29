import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaAdmin } from '@/componentes/admin/casca-admin';
import { TelaLojas } from '@/componentes/admin/lojas/tela-lojas';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, FALHA_DE_REDE, simularRespostasApi } from '../../apoio/api';
import { respostaErro, sessaoSuperAdmin } from '../../apoio/autenticacao';
import { CURSOR_LOJAS, listaLojasAdmin, lojaDoZe, lojaEmTeste } from '../../apoio/lojas-admin';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Lojas em /admin/lojas (RF14, RF15). */

function abrirTela(...respostas: Parameters<typeof simularRespostasApi>) {
  const fetchSimulado = simularRespostasApi([200, sessaoSuperAdmin], ...respostas);
  render(
    <ProvedorSessao>
      <CascaAdmin>
        <TelaLojas />
      </CascaAdmin>
    </ProvedorSessao>,
  );
  return fetchSimulado;
}

async function itens() {
  return within(await screen.findByRole('list', { name: 'Lojas da plataforma' })).getAllByRole('listitem');
}

const bloqueadaDoZe2 = {
  ...lojaEmTeste,
  nome: 'Loja Bloqueada',
  situacao: 'bloqueada',
  bloqueadaPeloSuperAdmin: true,
} as const;

describe('TelaLojas', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra, por loja, nome, lojista, situações pelos rótulos, plano com valor e datas no fuso de São Paulo', async () => {
    abrirTela([200, listaLojasAdmin]);

    const [ze] = await itens();

    expect(ze).toHaveTextContent('Lanchonete do Zé');
    expect(ze).toHaveTextContent('José Almeida');
    expect(ze).toHaveTextContent('ze@exemplo.com');
    expect(ze).toHaveTextContent('Ativa');
    expect(ze).toHaveTextContent('Cobrança mensal automática');
    expect(ze).toHaveTextContent('Básico');
    expect(ze).toHaveTextContent('R$ 49,90');
    expect(ze).toHaveTextContent('21/11/2026');
    expect(ze).toHaveTextContent('10/11/2026');
    expect(ze).toHaveTextContent('04/12/2026');
  });

  it('o slug é um link para a página da loja em nova aba', async () => {
    abrirTela([200, listaLojasAdmin]);

    const link = await screen.findByRole('link', { name: /lanchonete-do-ze/ });

    expect(link).toHaveAttribute('href', '/lanchonete-do-ze');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('sem plano e sem cobrança, mostra "Sem plano" e "—"', async () => {
    abrirTela([200, listaLojasAdmin]);

    const emTeste = (await itens())[1];

    expect(emTeste).toHaveTextContent('Em teste');
    expect(emTeste).toHaveTextContent('Sem assinatura');
    expect(emTeste).toHaveTextContent('Sem plano');
    expect(emTeste).toHaveTextContent('28/11/2026');
    expect(within(emTeste).getByText('Próxima cobrança').nextElementSibling).toHaveTextContent('—');
  });

  describe('criar conta (RF14)', () => {
    const contaNova = {
      ...lojaEmTeste,
      id: 'a3b2c3d4e5f6a7b8c9d0e1f2',
      nome: 'Pastelaria da Maria',
      slug: 'pastelaria-da-maria',
      lojista: { nome: 'Maria Souza', email: 'maria@example.com' },
    };

    async function abrirFormulario() {
      await userEvent.click(await screen.findByRole('button', { name: 'Criar conta' }));
      return screen.findByRole('dialog', { name: 'Criar conta de lojista' });
    }

    async function preencher(dialogo: HTMLElement, campos: Record<string, string>) {
      for (const [rotulo, valor] of Object.entries(campos)) {
        await userEvent.type(within(dialogo).getByLabelText(rotulo), valor);
      }
    }

    const CAMPOS_VALIDOS = {
      'Nome do lojista': 'Maria Souza',
      'E-mail': 'maria@example.com',
      'Nome da loja': 'Pastelaria da Maria',
      'Endereço do cardápio': 'pastelaria-da-maria',
    };

    it('o formulário não pede senha e explica o link por e-mail e o teste grátis', async () => {
      abrirTela([200, listaLojasAdmin]);

      const dialogo = await abrirFormulario();

      expect(within(dialogo).queryByLabelText(/senha/i)).not.toBeInTheDocument();
      expect(dialogo).toHaveTextContent(
        'O lojista recebe por e-mail um link para definir a senha, válido por 1 hora. A loja começa com 7 dias de teste grátis.',
      );
    });

    it('campos inválidos mostram o erro no campo, sem chamar a API', async () => {
      const fetchSimulado = abrirTela([200, listaLojasAdmin]);
      const dialogo = await abrirFormulario();

      await userEvent.click(within(dialogo).getByRole('button', { name: 'Criar conta' }));

      expect(within(dialogo).getByLabelText('E-mail')).toBeInvalid();
      expect(within(dialogo).getByLabelText('Nome do lojista')).toHaveFocus();
      expect(fetchSimulado).toHaveBeenCalledTimes(2);
    });

    it('envia os quatro campos, põe a conta no topo da lista sem reler e anuncia o envio do link', async () => {
      const fetchSimulado = abrirTela([200, listaLojasAdmin], [201, contaNova]);
      const dialogo = await abrirFormulario();
      await preencher(dialogo, CAMPOS_VALIDOS);

      await userEvent.click(within(dialogo).getByRole('button', { name: 'Criar conta' }));

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      const lista = await itens();
      expect(lista).toHaveLength(3);
      expect(lista[0]).toHaveTextContent('Pastelaria da Maria');
      expect(
        await screen.findByText('Conta criada. O link para definir a senha foi enviado para maria@example.com.'),
      ).toBeInTheDocument();
      const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
      expect(url).toMatch(/\/api\/admin\/lojas$/);
      expect(opcoes.method).toBe('POST');
      expect(JSON.parse(opcoes.body as string)).toEqual({
        nome: 'Maria Souza',
        email: 'maria@example.com',
        nomeLoja: 'Pastelaria da Maria',
        slug: 'pastelaria-da-maria',
      });
      expect(fetchSimulado).toHaveBeenCalledTimes(3);
      expect(JSON.stringify({ ...localStorage })).not.toMatch(/maria@example/);
    });

    it('EMAIL_JA_CADASTRADO aparece no campo do e-mail e o formulário continua aberto', async () => {
      abrirTela([200, listaLojasAdmin], [409, respostaErro('EMAIL_JA_CADASTRADO', 'Este e-mail já tem conta.')]);
      const dialogo = await abrirFormulario();
      await preencher(dialogo, CAMPOS_VALIDOS);

      await userEvent.click(within(dialogo).getByRole('button', { name: 'Criar conta' }));

      expect(await within(dialogo).findByText('Este e-mail já tem conta.')).toBeInTheDocument();
      expect(within(dialogo).getByLabelText('E-mail')).toBeInvalid();
      expect(within(dialogo).getByLabelText('Endereço do cardápio')).toBeValid();
    });

    it('SLUG_INDISPONIVEL aparece no campo do endereço', async () => {
      abrirTela([200, listaLojasAdmin], [409, respostaErro('SLUG_INDISPONIVEL', 'Este endereço já está em uso.')]);
      const dialogo = await abrirFormulario();
      await preencher(dialogo, CAMPOS_VALIDOS);

      await userEvent.click(within(dialogo).getByRole('button', { name: 'Criar conta' }));

      expect(await within(dialogo).findByText('Este endereço já está em uso.')).toBeInTheDocument();
      expect(within(dialogo).getByLabelText('Endereço do cardápio')).toBeInvalid();
    });

    it('VALIDACAO do servidor mostra o detalhe no campo', async () => {
      abrirTela(
        [200, listaLojasAdmin],
        [
          400,
          {
            ...respostaErro('VALIDACAO', 'Dados inválidos.'),
            detalhes: [{ campo: 'slug', mensagem: 'Endereço reservado.' }],
          },
        ],
      );
      const dialogo = await abrirFormulario();
      await preencher(dialogo, CAMPOS_VALIDOS);

      await userEvent.click(within(dialogo).getByRole('button', { name: 'Criar conta' }));

      expect(await within(dialogo).findByText('Endereço reservado.')).toBeInTheDocument();
    });

    it('Cancelar fecha o formulário sem chamar a API', async () => {
      const fetchSimulado = abrirTela([200, listaLojasAdmin]);
      const dialogo = await abrirFormulario();

      await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(fetchSimulado).toHaveBeenCalledTimes(2);
    });

    it('depois de Cancelar, Criar conta abre o formulário de novo, vazio', async () => {
      abrirTela([200, listaLojasAdmin]);
      const dialogo = await abrirFormulario();
      await userEvent.type(within(dialogo).getByLabelText('E-mail'), 'maria@example.com');
      await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));

      const novo = await abrirFormulario();

      expect(within(novo).getByLabelText('E-mail')).toHaveValue('');
    });

    it('o endereço do cardápio não recebe correção automática do teclado', async () => {
      abrirTela([200, listaLojasAdmin]);
      const dialogo = await abrirFormulario();

      expect(within(dialogo).getByLabelText('Endereço do cardápio')).toHaveAttribute('spellcheck', 'false');
    });
  });

  it('lista vazia mostra "Nenhuma loja cadastrada." e nenhum "Carregar mais"', async () => {
    abrirTela([200, { lojas: [], proximoCursor: null }]);

    expect(await screen.findByText('Nenhuma loja cadastrada.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument();
  });

  it('"Carregar mais" acrescenta a página seguinte com o cursor, sem repetir, e some quando ele é null', async () => {
    const fetchSimulado = abrirTela(
      [200, { lojas: [lojaDoZe], proximoCursor: CURSOR_LOJAS }],
      [200, { lojas: [lojaEmTeste], proximoCursor: null }],
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Carregar mais' }));

    await screen.findByText('Pastelaria da Ana');
    expect(await itens()).toHaveLength(2);
    expect(chamadaFeita(fetchSimulado, 1).url).toMatch(/\/api\/admin\/lojas$/);
    expect(chamadaFeita(fetchSimulado, 2).url).toMatch(new RegExp(`/api/admin/lojas\\?cursor=${CURSOR_LOJAS}$`));
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).not.toBeInTheDocument();
  });

  it('falha ao abrir a lista mostra o aviso com "Tentar de novo"', async () => {
    abrirTela(FALHA_DE_REDE, [200, listaLojasAdmin]);

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('Lanchonete do Zé')).toBeInTheDocument();
  });

  it('mostra a mensagem da API quando a lista é recusada', async () => {
    abrirTela([403, respostaErro('ACESSO_NEGADO', 'Acesso negado.')]);

    expect(await screen.findByText('Acesso negado.')).toBeInTheDocument();
  });

  it('não grava nome nem e-mail do lojista no localStorage nem no console', async () => {
    const log = vi.spyOn(console, 'log');
    abrirTela([200, listaLojasAdmin]);
    await itens();

    expect(JSON.stringify({ ...localStorage })).not.toMatch(/José|ze@exemplo/);
    expect(log).not.toHaveBeenCalled();
  });

  describe('bloqueio (RF14)', () => {
    const bloqueadaDoZe = {
      ...lojaDoZe,
      situacao: 'bloqueada',
      bloqueadaPeloSuperAdmin: true,
    };

    it('oferece "Bloquear" na loja livre e "Desbloquear" na bloqueada pelo Super Admin', async () => {
      abrirTela([200, { lojas: [lojaDoZe, bloqueadaDoZe2], proximoCursor: null }]);

      const [livre, bloqueada] = await itens();

      expect(
        within(livre).getByRole('button', {
          name: 'Bloquear Lanchonete do Zé',
        }),
      ).toBeInTheDocument();
      expect(within(livre).queryByRole('button', { name: /^Desbloquear/ })).not.toBeInTheDocument();
      expect(
        within(bloqueada).getByRole('button', {
          name: 'Desbloquear Loja Bloqueada',
        }),
      ).toBeInTheDocument();
      expect(within(bloqueada).queryByRole('button', { name: /^Bloquear/ })).not.toBeInTheDocument();
    });

    it('Bloquear pede confirmação com o texto do bloqueio, sem chamar a API antes', async () => {
      const fetchSimulado = abrirTela([200, listaLojasAdmin]);

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Bloquear Lanchonete do Zé',
        }),
      );

      const dialogo = await screen.findByRole('dialog', {
        name: /Bloquear a loja Lanchonete do Zé\?/,
      });
      expect(dialogo).toHaveTextContent(
        'O cardápio continua visível, mas o checkout fica desabilitado na hora e o painel do lojista fica somente leitura. O pagamento da mensalidade não desfaz este bloqueio.',
      );
      expect(fetchSimulado).toHaveBeenCalledTimes(2);
    });

    it('Voltar fecha o diálogo sem chamar a API', async () => {
      const fetchSimulado = abrirTela([200, listaLojasAdmin]);
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Bloquear Lanchonete do Zé',
        }),
      );

      await userEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Voltar',
        }),
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(fetchSimulado).toHaveBeenCalledTimes(2);
    });

    it('depois de Voltar, Bloquear abre o diálogo de novo', async () => {
      abrirTela([200, listaLojasAdmin]);
      const botao = await screen.findByRole('button', {
        name: 'Bloquear Lanchonete do Zé',
      });
      await userEvent.click(botao);
      await userEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Voltar',
        }),
      );

      await userEvent.click(botao);

      expect(
        await screen.findByRole('dialog', {
          name: /Bloquear a loja Lanchonete do Zé\?/,
        }),
      ).toBeInTheDocument();
    });

    it('confirmar bloqueio envia { bloqueada: true } e troca a linha pela loja devolvida, com o botão Desbloquear', async () => {
      const fetchSimulado = abrirTela([200, listaLojasAdmin], [200, bloqueadaDoZe]);
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Bloquear Lanchonete do Zé',
        }),
      );

      await userEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Bloquear',
        }),
      );

      const chamada = chamadaFeita(fetchSimulado, 2);
      expect(chamada.url).toMatch(new RegExp(`/api/admin/lojas/${lojaDoZe.id}/bloqueio$`));
      expect(chamada.opcoes.method).toBe('PATCH');
      expect(chamada.opcoes.body).toBe(JSON.stringify({ bloqueada: true }));
      const [linha] = await itens();
      expect(
        await within(linha).findByRole('button', {
          name: 'Desbloquear Lanchonete do Zé',
        }),
      ).toBeInTheDocument();
      expect(linha).toHaveTextContent('Bloqueada');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(await screen.findByText('Lanchonete do Zé foi bloqueada.')).toBeInTheDocument();
    });

    it('confirmar desbloqueio envia { bloqueada: false } e mostra a loja de volta como ativa', async () => {
      const fetchSimulado = abrirTela([200, { lojas: [bloqueadaDoZe], proximoCursor: null }], [200, lojaDoZe]);
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Desbloquear Lanchonete do Zé',
        }),
      );
      const dialogo = await screen.findByRole('dialog', {
        name: /Desbloquear a loja Lanchonete do Zé\?/,
      });
      expect(dialogo).toHaveTextContent(
        'Ela volta à situação da assinatura. Se estiver sem pagamento há mais de 3 dias, continua bloqueada até o pagamento.',
      );

      await userEvent.click(within(dialogo).getByRole('button', { name: 'Desbloquear' }));

      expect(chamadaFeita(fetchSimulado, 2).opcoes.body).toBe(JSON.stringify({ bloqueada: false }));
      const [linha] = await itens();
      expect(
        await within(linha).findByRole('button', {
          name: 'Bloquear Lanchonete do Zé',
        }),
      ).toBeInTheDocument();
      expect(linha).toHaveTextContent('Ativa');
      expect(await screen.findByText('Lanchonete do Zé foi desbloqueada.')).toBeInTheDocument();
    });

    it('desbloqueio que volta bloqueada por falta de pagamento diz isso', async () => {
      const semPagamento = {
        ...lojaDoZe,
        situacao: 'bloqueada',
        bloqueadaPeloSuperAdmin: false,
      };
      abrirTela([200, { lojas: [bloqueadaDoZe], proximoCursor: null }], [200, semPagamento]);
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Desbloquear Lanchonete do Zé',
        }),
      );

      await userEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Desbloquear',
        }),
      );

      expect(await screen.findByText('A loja continua bloqueada por falta de pagamento.')).toBeInTheDocument();
      expect(screen.queryByText('Lanchonete do Zé foi desbloqueada.')).not.toBeInTheDocument();
      const [linha] = await itens();
      expect(
        within(linha).getByRole('button', {
          name: 'Bloquear Lanchonete do Zé',
        }),
      ).toBeInTheDocument();
    });

    it('LOJA_NAO_ENCONTRADA relê a lista e mostra a mensagem', async () => {
      const fetchSimulado = abrirTela(
        [200, listaLojasAdmin],
        [404, respostaErro('LOJA_NAO_ENCONTRADA', 'Loja não encontrada.')],
        [200, { lojas: [lojaEmTeste], proximoCursor: null }],
      );
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Bloquear Lanchonete do Zé',
        }),
      );

      await userEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Bloquear',
        }),
      );

      expect(await screen.findByText('Loja não encontrada.')).toBeInTheDocument();
      await waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(4));
      expect(await itens()).toHaveLength(1);
      expect(screen.queryByText('Lanchonete do Zé')).not.toBeInTheDocument();
      expect(screen.getByText('Loja não encontrada.')).toBeInTheDocument();
    });

    it('outro erro fecha o diálogo, mostra a mensagem e mantém a linha como estava', async () => {
      abrirTela([200, listaLojasAdmin], [500, respostaErro('ERRO_INTERNO', 'Algo deu errado.')]);
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Bloquear Lanchonete do Zé',
        }),
      );

      await userEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Bloquear',
        }),
      );

      expect(await screen.findByText('Algo deu errado.')).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Bloquear Lanchonete do Zé' })).toBeInTheDocument();
    });
  });
});
