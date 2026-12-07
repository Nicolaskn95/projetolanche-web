import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { CampoCep, CampoDinheiro, CampoTelefone } from '@/componentes/base/campo-mascarado';

function DinheiroControlado({ aoMudar }: { readonly aoMudar?: (texto: string) => void }) {
  const [valor, setValor] = useState('');
  return (
    <CampoDinheiro
      rotulo="Preço"
      nome="preco"
      valor={valor}
      aoMudar={(texto) => {
        setValor(texto);
        aoMudar?.(texto);
      }}
    />
  );
}

describe('CampoTelefone', () => {
  it('mostra a máscara enquanto se digita e fala o valor formatado ao leitor de tela', async () => {
    render(<CampoTelefone rotulo="WhatsApp" nome="whatsapp" />);
    const campo = screen.getByLabelText('WhatsApp');

    await userEvent.type(campo, '11987654321');

    expect(campo).toHaveValue('(11) 98765-4321');
    expect(campo).toHaveAttribute('inputmode', 'tel');
  });

  it('começa com o valor inicial formatado', () => {
    render(<CampoTelefone rotulo="WhatsApp" nome="whatsapp" valorInicial="1134567890" />);

    expect(screen.getByLabelText('WhatsApp')).toHaveValue('(11) 3456-7890');
  });

  it.each(['+55 (11) 98765-4321', '55 11 98765 4321', '11.98765.4321', ' 11 98765-4321 '])(
    'colar "%s" dá o mesmo valor limpo',
    async (colado) => {
      render(<CampoTelefone rotulo="WhatsApp" nome="whatsapp" />);
      await userEvent.click(screen.getByLabelText('WhatsApp'));

      await userEvent.paste(colado);

      expect(screen.getByLabelText('WhatsApp')).toHaveValue('(11) 98765-4321');
    },
  );

  it('apaga com Backspace até esvaziar, passando pelos separadores', async () => {
    render(<CampoTelefone rotulo="WhatsApp" nome="whatsapp" valorInicial="11987654321" />);
    const campo = screen.getByLabelText('WhatsApp');
    await userEvent.click(campo);

    await userEvent.keyboard('{Backspace}');
    expect(campo).toHaveValue('(11) 9876-5432');
    await userEvent.keyboard('{Backspace>7/}');
    expect(campo).toHaveValue('(11) 9');
    await userEvent.keyboard('{Backspace>9/}');
    expect(campo).toHaveValue('');
  });

  it('apaga no meio do texto e o cursor fica onde se apagou, sem pular para o fim', async () => {
    render(<CampoTelefone rotulo="WhatsApp" nome="whatsapp" valorInicial="11987654321" />);
    const campo = screen.getByLabelText<HTMLInputElement>('WhatsApp');
    await userEvent.click(campo);
    campo.setSelectionRange(8, 8);

    await userEvent.keyboard('{Backspace}');

    expect(campo).toHaveValue('(11) 9865-4321');
    expect(campo.selectionStart).toBe(7);
  });

  it('digitar no meio mantém o cursor depois do dígito digitado', async () => {
    render(<CampoTelefone rotulo="WhatsApp" nome="whatsapp" valorInicial="119876543" />);
    const campo = screen.getByLabelText<HTMLInputElement>('WhatsApp');
    await userEvent.click(campo);
    campo.setSelectionRange(4, 4);

    await userEvent.keyboard('0');

    expect(campo).toHaveValue('(11) 0987-6543');
    expect(campo.selectionStart).toBe(6);
  });

  it('apagar só um separador não muda o texto nem joga o cursor para o fim', async () => {
    render(<CampoTelefone rotulo="WhatsApp" nome="whatsapp" valorInicial="11987654321" />);
    const campo = screen.getByLabelText<HTMLInputElement>('WhatsApp');
    await userEvent.click(campo);
    campo.setSelectionRange(5, 5);

    await userEvent.keyboard('{Backspace}');

    expect(campo).toHaveValue('(11) 98765-4321');
    expect(campo.selectionStart).toBe(3);
  });

  it('avisa o formulário a cada mudança, quando ele controla o valor', async () => {
    const aoMudar = vi.fn();
    render(<CampoTelefone rotulo="WhatsApp" nome="whatsapp" valor="" aoMudar={aoMudar} />);

    await userEvent.type(screen.getByLabelText('WhatsApp'), '1');

    expect(aoMudar).toHaveBeenCalledWith('(1');
  });
});

describe('CampoCep', () => {
  it('formata 00000-000 e ignora o que não é dígito', async () => {
    render(<CampoCep rotulo="CEP" nome="cep" />);
    const campo = screen.getByLabelText('CEP');

    await userEvent.type(campo, '01.310abc-1009');

    expect(campo).toHaveValue('01310-100');
    expect(campo).toHaveAttribute('inputmode', 'numeric');
  });

  it('colar o CEP com ou sem traço dá o mesmo valor', async () => {
    render(<CampoCep rotulo="CEP" nome="cep" valorInicial="" />);
    await userEvent.click(screen.getByLabelText('CEP'));

    await userEvent.paste('01310100');
    expect(screen.getByLabelText('CEP')).toHaveValue('01310-100');
  });

  it('apaga um dígito por vez, tirando o traço quando sobram 5', async () => {
    render(<CampoCep rotulo="CEP" nome="cep" valorInicial="01310100" />);
    await userEvent.click(screen.getByLabelText('CEP'));

    await userEvent.keyboard('{Backspace}');
    expect(screen.getByLabelText('CEP')).toHaveValue('01310-10');
    await userEvent.keyboard('{Backspace>2/}');
    expect(screen.getByLabelText('CEP')).toHaveValue('01310');
  });
});

describe('CampoDinheiro', () => {
  it('digita da direita para a esquerda e entrega o texto de reais ao formulário', async () => {
    const aoMudar = vi.fn();
    render(<DinheiroControlado aoMudar={aoMudar} />);
    const campo = screen.getByLabelText('Preço');

    await userEvent.type(campo, '1234');

    expect(campo).toHaveValue('R$ 12,34');
    expect(aoMudar).toHaveBeenLastCalledWith('12,34');
    expect(campo).toHaveAttribute('placeholder', 'R$ 0,00');
  });

  it('mostra o valor que o formulário já tem e separa o milhar', () => {
    render(<CampoDinheiro rotulo="Preço" nome="preco" valor="1234,50" />);

    expect(screen.getByLabelText('Preço')).toHaveValue('R$ 1.234,50');
  });

  it('colar texto com símbolo, ponto e vírgula vale o mesmo que digitar os dígitos', async () => {
    render(<DinheiroControlado />);
    await userEvent.click(screen.getByLabelText('Preço'));

    await userEvent.paste('R$ 12,34');

    expect(screen.getByLabelText('Preço')).toHaveValue('R$ 12,34');
  });

  it('apaga da direita para a esquerda até R$ 0,00, sem ficar vazio', async () => {
    const aoMudar = vi.fn();
    render(<DinheiroControlado aoMudar={aoMudar} />);
    const campo = screen.getByLabelText('Preço');
    await userEvent.type(campo, '125');

    await userEvent.keyboard('{Backspace}');
    expect(campo).toHaveValue('R$ 0,12');
    await userEvent.keyboard('{Backspace}');
    expect(campo).toHaveValue('R$ 0,01');
    await userEvent.keyboard('{Backspace}');
    expect(campo).toHaveValue('R$ 0,00');
    expect(aoMudar).toHaveBeenLastCalledWith('0,00');
    await userEvent.keyboard('{Backspace}');
    expect(campo).toHaveValue('R$ 0,00');
  });

  it('sem quem ouça a mudança, digitar não quebra o campo', async () => {
    render(<CampoDinheiro rotulo="Preço" nome="preco" />);

    await userEvent.type(screen.getByLabelText('Preço'), '1');

    expect(screen.getByLabelText('Preço')).toBeInTheDocument();
  });

  it('o cursor fica sempre no fim', async () => {
    render(<DinheiroControlado />);
    const campo = screen.getByLabelText<HTMLInputElement>('Preço');

    await userEvent.type(campo, '1234');

    expect(campo.selectionStart).toBe('R$ 12,34'.length);
  });
});
