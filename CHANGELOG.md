# Changelog

Todas as mudanças relevantes do front-end ficam registradas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa [versionamento semântico](https://semver.org/lang/pt-BR/). Cada etapa do MVP concluída vira uma versão `0.N.0`; correção depois da etapa vira `0.N.1`, `0.N.2`…; a `1.0.0` fica para o fim do MVP (etapa 7). A política está em `contratos/decisoes/versionamento.md`, no repositório raiz.

## [Não lançado]

## [1.0.0-rc.7] - 2026-12-13

Sétima candidata à 1.0.0, só para teste: checkout mais simples, tela Loja em abas, bairro pelo CEP e animação de espera própria. O mapa ainda usa o endereço público do OpenStreetMap: trocar antes de implantar em produção.

### Adicionado

- Entrega por bairro: o lojista digita o CEP, e a cidade e o bairro vêm preenchidos, com o mesmo nome do endereço do cliente (RF11).
- Animação com "Carregando...", em que o ícone do PagMenu vira um lanche e volta a ser o ícone, enquanto as telas do painel, da administração e o checkout carregam; acompanha o tema claro e o escuro.
- Contador de caracteres na descrição do produto (até 500).

### Alterado

- Checkout: a rua, o bairro e a cidade vêm do CEP e ficam travados; só se digita o que o CEP não trouxe. O campo UF saiu (RF16).
- Política de privacidade com a entrega por raio, o entregador e o CPF no PIX pelo PagBank (RNF09).
- Tela Loja em quatro abas (Dados da loja, Pedidos, Funcionamento e Endereço) com um "Salvar alterações" só, numa barra que aparece quando há algo não salvo, com "Descartar". Só as partes mudadas são enviadas, ao mesmo tempo (RF23, RF25, RF37).
- Checkout no modo raio: com o endereço completo, a taxa aparece sozinha, sem mapa nem confirmação. O mapa só abre quando o endereço não é achado com precisão (RF05, RF16).
- O aviso de mensagens pelo WhatsApp só aparece no checkout quando a loja está com o WhatsApp conectado; o link da política de privacidade aparece sempre (RNF09).

### Removido

- "Usar minha localização" no checkout: o cliente informa o CEP (RF16).

## [1.0.0-rc.6] - 2026-12-12

Sexta candidata à 1.0.0: entrega por raio no painel e no checkout (F82 a F86).

### Adicionado

- Entrega por raio no painel: escolha entre bairro e raio, faixas de distância com valor, raio no mapa para arrastar ou digitar e prévia do que muda antes de salvar (RF11).
- Ponto da loja no mapa, no endereço da loja (RF11, RF23).
- Checkout no modo raio: "Usar minha localização", endereço com pino no mapa, taxa da faixa depois de confirmar o local e aviso quando a taxa muda antes de finalizar (RF05, RF16, RF20).
- Variáveis `NEXT_PUBLIC_MAPA_URL_TILES` e `NEXT_PUBLIC_MAPA_ATRIBUICAO`, gravadas na imagem na construção.

### Alterado

- Tela do WhatsApp: o aviso antes do QR Code diz que o risco de banimento existe mesmo com uso correto e traz três recomendações para reduzi-lo; a caixa de confirmação cita a restrição ou o bloqueio do número (RNF04).

## [1.0.0-rc.5] - 2026-12-12

Quinta candidata à 1.0.0: PagBank como segundo provedor de PIX (F80, F81).

### Adicionado

- Campo de CPF no checkout, só quando o PIX da loja é pelo PagBank, com máscara e validação; o CPF não fica guardado no aparelho.
- Confirmação ao trocar o provedor de PIX em `/admin/pix`, com PagBank na lista.

### Alterado

- As telas de pagamentos do lojista mostram o nome do provedor ativo (Mercado Pago ou PagBank) em vez de "Mercado Pago" fixo; a página de volta da conexão não cita provedor.

## [1.0.0-rc.4] - 2026-12-10

Quarta candidata à 1.0.0: pedidos do dono de 07/12 a 10/12 no painel do lojista (F70 a F79). Só front; a API muda só de versão.

### Adicionado

- Barra de cima do painel, fixa ao rolar: sino com o número de pedidos em Novo e lista "Notificações" (clique abre o pedido no Kanban), avatar da loja (logo ou iniciais) com menu de nome da loja, e-mail, Perfil e Sair.
- Alertas neste aparelho, no menu do avatar: notificação do sistema de pedido novo (liga e desliga, pede a permissão do navegador) e escolha do som de pedido novo (Bipe, Campainha ou Sino), com prévia.
- Som e notificação de pedido novo em qualquer tela do painel, tocando uma vez só; o som do cancelamento automático não muda.
- Aviso do som em todo o painel com "Ativar som" e "Agora não", lembrado no aparelho.
- Número de pedidos em Novo no item Pedidos (pílula ao lado do rótulo; sobre o ícone com a barra recolhida) e no botão do menu do celular.
- Aba Loja reorganizada, com o cartão "Aceite do pedido" e um só "Salvar"; o aviso de endereço faltando leva à configuração.
- Miniatura de prévia ao lado do arquivo escolhido no logo, na capa e na foto do produto; o campo é esvaziado se o envio falhar.
- O caminho do pedido no acompanhamento anda com animação quando o status muda.

### Alterado

- "Perfil" e "Sair" saíram da barra lateral e da gaveta: ficam no menu do avatar. O Super Admin não muda.
- O item Pedidos voltou ao ícone de prancheta.

## [1.0.0-rc.3] - 2026-12-07

Terceira candidata à 1.0.0: pedidos do dono de 06/12 e as lacunas fechadas no levantamento (RF37, RF38, RF39, RF28 ampliado).

### Adicionado

- Perfil do lojista e do Super Admin com troca de senha; os outros aparelhos saem da conta na hora (RF39).
- Campo de senha com botão de mostrar e checklist da força (8+, maiúscula, minúscula, número) em toda senha nova.
- Coluna Novo do Kanban com faixas amarela e vermelha pelo prazo de aceite, aviso e som próprios do cancelamento automático e modal "Cancelados automaticamente" de hoje (RF37, RF38).
- Cartões "Prazo de aceite" e "Alertas da coluna Novo" na tela Loja.
- Pedidos no celular em abas com ação rápida em cada cartão; botão para ligar e desligar o som; estornos em modal.
- Barra lateral do painel recolhível, em gaveta no celular.
- Máscaras de telefone, CEP e dinheiro; "Sem número" (`S/N`); endereço da loja preenchido pelo CEP.
- Aparência com prévia fixa no desktop e em modal no celular, e recorte quadrado do logo.
- Cupons em grade, com visual de voucher.
- Logo do PagMenu na página inicial e no painel; favicon, ícone de app e manifesto; a aba do cardápio usa o logo da loja.

### Corrigido

- O aviso, o som e a lista do cancelamento automático não reagiam ao evento: a conexão única do painel não repassava `pedido:cancelado_automaticamente`.
- O ícone do botão do som sumia (largura zero).
- `apple-icon.png` e `manifest.webmanifest` respondiam 404 pela regra de slug do proxy.
- Botões da página inicial sem o cobalto do site: as cores do botão do tema venciam, e no tema escuro "Criar a conta da loja" ficava ilegível no cabeçalho. Agora usam variantes próprias (`site`, `siteContorno`).

## [1.0.0-rc.2] - 2026-12-05

Segunda candidata à 1.0.0: acrescenta a personalização do cardápio pedida pelo dono depois da rc.1 (RF35, RF36). Publica as imagens para a implantação de produção.

### Adicionado

- Padrão de fundo do cardápio (RF35): 8 padrões só em CSS na cor da loja (dois adaptados do Uiverse.io, com crédito), escolhidos em Aparência com prévia.
- Estilo do cabeçalho do cardápio (RF36): toldo, capa com logo, compacto fixo, cartão flutuante e hero com parallax; foto de capa enviada em Aparência (até 1600 px).
- Simulador da página inicial: moldura de iPhone, seletor de padrão de fundo e de estilo do cabeçalho.

## [1.0.0-rc.1] - 2026-12-01

Candidata à 1.0.0 (etapa 7: LGPD, observabilidade e implantação). Publica as imagens para a implantação de produção; vira `1.0.0` depois das conferências de produção.

### Adicionado

- Política de privacidade: link no checkout e página `/<slug>/privacidade` com o nome e o telefone da loja (RNF09).
- Exclusão dos dados do cliente pelo painel, e pedidos sem cliente mostrados sem quebrar (RNF09).
- Erros do servidor do Next.js em linha JSON, com o token do link mascarado, e enviados ao GlitchTip sem dado pessoal (RNF13, RNF09).
- Item "Erros" no menu do `/admin`, que abre o GlitchTip em outra aba.
- Imagem Docker do front-end, publicada no GitHub Container Registry na tag `v*` (RNF12).
- Script de medição do LCP do cardápio em Slow 4G (RNF11; a medição é feita na implantação).
- Licença: todos os direitos reservados.

### Corrigido

- Aviso do build sobre `process.stdout` no runtime Edge.

## [0.6.0] - 2026-11-29

Etapa 6: Super Admin, planos e assinaturas.

### Adicionado

- Área `/admin` do Super Admin e aviso de loja bloqueada no cardápio (RF14, RF33).
- Telas de planos e de lojas do Super Admin (RF14, RF15, RF31).
- Tela de assinatura no painel, com Assinar e a volta do Mercado Pago (RF15, RF32).
- Aviso de falta de pagamento e painel somente leitura da loja bloqueada (RF33).
- Bloquear e desbloquear loja e criar conta de lojista pelo Super Admin (RF14).
- Métricas da plataforma no início do `/admin` (RF34).
- PIX da plataforma em `/admin/pix` e o efeito em `/painel/pagamentos`.

### Corrigido

- Frase "O PIX aparece no checkout da sua loja." mostrada com o PIX desligado pela plataforma.

### Pendente do dono

- Conferências que exigem criar pedido, feitas quando o dono fornecer números de celular para teste: checkout recusado em loja bloqueada, loja inadimplente recebendo pedidos, pedido PIX já criado com o PIX desligado e Dinheiro e Cartão na Entrega no checkout.
- Cobrança real da assinatura no Mercado Pago, com as credenciais do dono (conferida com o servidor simulado).

## [0.5.0] - 2026-11-28

Etapa 5: cupons, clientes e faturamento.

### Adicionado

- Tela de cupons de valor fixo e percentual (RF27).
- Cupom no checkout (RF18).
- Clientes e histórico de pedidos no painel (RF13).
- Faturamento do mês no início do painel (RF13).

## [0.4.0] - 2026-11-27

Etapa 4: WhatsApp e motoboys.

### Adicionado

- Tela de WhatsApp com QR Code, confirmação do risco e faixa de queda no painel (RF30, RNF04).
- Tela de entregadores com cadastro e edição, despacho com escolha do entregador no Kanban e contagem de entregas por período (RF28).
- Aviso no checkout de que as mensagens vão pelo WhatsApp (RNF09).

## [0.3.0] - 2026-11-22

Etapa 3: PIX.

### Adicionado

- Telas de conexão e desconexão do provedor PIX (RF29).
- Checkout com PIX Online e acompanhamento com QR Code, copia e cola e expiração em 30 minutos (RF06, RF10, RF19).
- Kanban com pedidos PIX e resultado dos estornos no painel (RF10, RF26).

### Alterado

- Kanban mais largo e cartões reorganizados para caber em 1280 px.

## [0.2.0] - 2026-11-21

Etapa 2: pedido sem PIX.

### Adicionado

- Pausa da loja, regras de pedido e zonas de entrega no painel (RF11, RF24, RF25).
- Carrinho por loja no cardápio (RF03).
- Checkout com identificação, entrega e pagamento na entrega (RF04, RF05, RF16).
- Página de acompanhamento do pedido com cancelamento pelo cliente (RF17, RF19).
- Kanban de pedidos no painel com avançar, recusar e cancelar (RF09).
- Tempo real no Kanban e no acompanhamento (RNF02).
- Versão em markdown do cardápio público e `/llms.txt`, só em desenvolvimento.

## [0.1.0] - 2026-11-20

Etapa 1: loja e cardápio.

### Adicionado

- Cliente HTTP e sessão com token só em memória e renovação.
- Telas de entrar, cadastro, recuperar e redefinir senha, e casca do painel (RF21, RF22).
- Tela da loja: contato, endereço e horário de funcionamento (RF23).
- Tela de aparência: logo, cor principal e prévia do cardápio, com tema white label (RF12).
- Gestão do cardápio no painel: categorias, grupos de opções, produtos e foto (RF08, RNF17).
- Cardápio público da loja e personalização do item (RF01, RF02).

## [0.0.0] - 2026-11-14

Etapa 0: fundação.

### Adicionado

- Projeto Next.js com os contratos copiados, proxy de slug e esqueleto das três áreas.
- Vitest configurado para o mutator.
- Cliente HTTP inicial, erro de API e serviço de saúde.

[Não lançado]: v1.0.0-rc.2...HEAD
[1.0.0-rc.2]: v1.0.0-rc.1...v1.0.0-rc.2
[1.0.0-rc.1]: v0.6.0...v1.0.0-rc.1
[0.6.0]: v0.5.0...v0.6.0
[0.5.0]: v0.4.0...v0.5.0
[0.4.0]: v0.3.0...v0.4.0
[0.3.0]: v0.2.0...v0.3.0
[0.2.0]: v0.1.0...v0.2.0
[0.1.0]: v0.0.0...v0.1.0
[0.0.0]: v0.0.0
