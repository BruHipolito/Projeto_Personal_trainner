# Handoff de design — EloFit

Plataforma que conecta alunos de academia a personal trainers autônomos. Este documento traz tudo o que é preciso para implementar as telas: tokens, tipografia, componentes, telas com comportamento, assets (logo, ícones, ilustrações e imagens) e pontos em aberto.

- **Figma (fonte da verdade):** https://www.figma.com/design/B1t7as3Fvgr5bqJvPBKFpa
  - Página `📱 Aluno — Mobile`: telas 01 a 06
  - Página `💻 Personal — Desktop`: telas 07 a 10
  - Página `🧩 Ícones & Imagens`: componentes, ícones, logo e imagens
- **Casos de uso:** [../specs/use-cases.md](../specs/use-cases.md). Cada tela abaixo cita o UC e as regras (RN) que implementa.
- **Nome "EloFit":** provisório. Se mudar, troque o logo em `assets/logo/` e os textos.

## Estrutura desta pasta

```
design/
├── HANDOFF.md                  ← este documento
├── tokens/
│   ├── tokens.json             ← tokens no formato W3C Design Tokens
│   └── tokens.css              ← as mesmas variáveis em CSS (com @import das fontes)
├── assets/
│   ├── logo/                   ← símbolo e logo completo (SVG + PNG transparente)
│   ├── icons/                  ← 9 ícones de interface em SVG (currentColor)
│   ├── illustrations/          ← imagens de destaque (boas-vindas e código de vínculo)
│   ├── avatars/                ← avatares de exemplo
│   └── exercises/              ← miniaturas de exercícios
└── screens/
    ├── aluno-mobile/           ← 6 telas, PNG @2x (780 px de largura)
    └── personal-desktop/       ← 4 telas, PNG @2x (2880 px de largura)
```

---

## 1. Princípios

1. **Aluno no celular, personal no computador.** O aluno usa a página no celular, na academia, com uma mão e entre séries: alvos grandes (botões de 52 px, mínimo de 44 px para toque) e salvamento imediato. O personal monta treinos e analisa dados numa tela larga.
2. **Verde-limão = ação ou progresso.** Só a ação principal de cada tela, o item ativo e o progresso usam verde-limão. Ele nunca é usado como cor de texto sobre fundo claro (contraste insuficiente).
3. **Laranja = saúde e pendência.** Dor, lesão, restrição e itens pendentes usam a cor de alerta. Não usar para decoração.
4. **Escuro para foco, claro para leitura.** Telas de foco (boas-vindas, treino em andamento, cabeçalho do questionário, menu lateral) usam azul-marinho. Formulários e listas usam fundo cinza claro com cards brancos.

---

## 2. Tokens

Os valores completos estão em [tokens/tokens.json](tokens/tokens.json) e [tokens/tokens.css](tokens/tokens.css). No Figma, todas as cores estão ligadas à coleção de variáveis **Paleta**.

### 2.1 Cores

| Token | Hex | Uso |
|---|---|---|
| `navy` (Azul-marinho) | `#071A33` | Texto principal, fundos escuros, menu lateral, botão "Escuro" |
| `blue` (Azul secundário) | `#12345A` | Superfícies sobre o marinho, trilhas de progresso, avatar de iniciais |
| `lime` (Verde-limão) | `#A8F000` | Botão primário, item ativo, progresso, check concluído |
| `gray` (Cinza claro) | `#EAF0F5` | Fundo das telas claras, campos secundários |
| `white` (Branco) | `#FFFFFF` | Cards, campos, texto sobre fundo escuro |
| `alert` (Apoio/Alerta) | `#FF6B4A` | Dor, lesão, restrição, pendência. **Fora da paleta original**, adicionada para estados de alerta |
| `text-muted` (Apoio/Texto suave) | `#5C6E85` | Legendas, metadados, placeholders |

**Tons (cores com transparência):** `alert` 8% e 14%, `lime` 18% e 30%, `blue` 12%, 15%, 20% e 30%, `gray` 70% (texto secundário sobre o marinho), `navy` 72% (overlay). No Figma ficam no grupo `Tons/` da coleção Paleta.

> A borda dos campos usa azul secundário a 18%, igual ao Figma (`--border-field` em `tokens.css`).

### 2.2 Contraste (WCAG)

| Combinação | Situação |
|---|---|
| Marinho sobre verde-limão (botão primário) | ✅ Muito alto |
| Branco sobre marinho | ✅ Muito alto |
| Verde-limão sobre marinho (rótulos de destaque) | ✅ Alto |
| `text-muted` sobre cinza claro | ✅ ~4,5:1 (limite do AA para texto normal; não clarear) |
| **Branco sobre alerta** (botões "Relatar dor", "Enviar alerta", "Ajustar treino") | ⚠️ ~2,8:1. Não passa no AA nem para texto grande. **Na implementação, use texto marinho sobre o laranja** ou escureça o fundo do botão para algo como `#D9472A`. O Figma ainda mostra texto branco. |
| Verde-limão sobre branco ou cinza | ❌ Não usar como texto |

### 2.3 Tipografia

Fontes do Google Fonts: **Sora** (600 e 700) para títulos e números, **Manrope** (400, 600 e 700) para o resto.

| Estilo | Fonte | Tamanho / altura de linha | Onde |
|---|---|---|---|
| display-xl | Sora Bold | 34 / 40 | Título das boas-vindas |
| timer | Sora Bold | 42 | Cronômetro de descanso |
| code | Sora Bold | 40 | Caracteres do código de vínculo (desktop) |
| page-title-desktop / kpi | Sora Bold | 30 | Título de página e número de indicador |
| page-title-mobile | Sora Bold | 26 / 32 | Título de tela no celular |
| card-title-lg | Sora Bold | 24 | "Inferiores & core" |
| heading | Sora Bold | 18–20 | Títulos de card e de bottom sheet |
| exercise-name | Sora SemiBold | 15–17 | Nome do exercício |
| button | Manrope Bold | 16 | Botões |
| body-lg | Manrope Regular | 15 / 22 | Valores de campo, parágrafos de destaque |
| body | Manrope Regular | 14 / 20 | Texto corrido |
| label | Manrope SemiBold | 13 / 18 | Rótulos de campo e de seção |
| caption | Manrope Regular | 12 / 17 | Ajuda, metadados |
| overline | Manrope Bold, caixa alta, +6% de espaçamento | 11 | Cabeçalhos de tabela, "TERÇA · TREINO B" |

### 2.4 Espaçamento, raios e grid

- **Espaçamento (base 4):** 4 · 8 · 12 · 16 · 20 · 24 · 28 · 32 · 40.
- **Raios:** 6 (checkbox) · 8 (inputs de tabela) · 12 (campos, miniaturas) · 14 (botões, tiles) · 20 (cards desktop) · 24 (cards de destaque mobile) · 28 (bottom sheet, card do código) · pill.
- **Mobile:** frame de 390 × 844. Margem lateral de 24 px (20 px no modo treino). Espaço entre blocos de 18 a 22 px. Barra de status de 44 px, barra de abas de 84 px fixa embaixo.
- **Desktop:** frame de 1440 px. Menu lateral fixo de 264 px. Conteúdo com margem de 40 px nas laterais e 36 px no topo, espaço de 20 a 24 px entre blocos. Coluna lateral direita de 320 a 360 px quando houver.
- **Sombras:** nenhuma. A hierarquia vem de cor de fundo (card branco sobre cinza) e bordas sutis.

---

## 3. Componentes

Todos estão como componentes na página `🧩 Ícones & Imagens` do Figma.

### Botão (`Botão`, propriedade `Tipo`)

| Tipo | Fundo | Texto | Borda | Uso |
|---|---|---|---|---|
| Primário | lime | navy | — | Ação principal (uma por tela) |
| Secundário | transparente | navy | 1,5 px navy | Ação alternativa em fundo claro |
| Contorno claro | transparente | white | 1,5 px white | Ação alternativa em fundo escuro |
| Alerta | alert | white → **usar navy** (ver 2.2) | — | Relatar dor, enviar alerta, ajustar treino |
| Escuro | navy | white | — | Ação em fundo claro sem competir com o primário |

Medidas: altura de 52 px no mobile e 48 px no desktop, raio de 14, padding lateral de 24, Manrope Bold 16. Ocupa a largura toda em formulários mobile.
Estados a implementar (não desenhados): hover (escurecer 6%), pressionado (escala 0,98), desabilitado (opacidade 40% e sem ponteiro), carregando (spinner no lugar do rótulo, largura mantida).

### Campo (`Campo`)
Rótulo Manrope SemiBold 13 com 8 px de espaço até a caixa. Caixa com 52 px de altura, raio 12, fundo branco, borda de 1,5 px (`--border-field`) e padding lateral de 16. Valor em Manrope 15.
Estados: foco (borda navy de 2 px), erro (borda alerta e mensagem em caption alerta abaixo), desabilitado (fundo cinza). A ajuda fica abaixo em caption `text-muted`.
Variações: **campo de código** (fundo marinho, ícone de código em verde-limão, Sora SemiBold 20 branco com espaçamento de 12%, máscara `XXXX-XXXX`) e **área de texto** (padding de 16, altura automática).

### Card de exercício (`Card exercício`)
Card branco, raio 18, padding de 12, espaço de 14 entre os itens. Miniatura de 64 × 64 com raio 12. Nome em Sora SemiBold 15, detalhe em caption `text-muted` (formato `4 × 10 · 40 kg · 90s descanso`). Tag opcional ("Substituível" ou "Alternativo · motivo") com fundo `lime-30`, ícone de substituir e texto 11 Bold. Círculo de conclusão de 28 px à direita (vazio: borda de 2 px `blue-30`; concluído: fundo lime com ✓).

### Seleções
- **Chip** (objetivo, filtros): pill, padding de 14 × 9, texto 13. Desmarcado: branco com borda; marcado: lime com texto Bold.
- **Segmentos** (dias, tempo, nível): itens de largura igual, raio 12, padding vertical de 11. Marcado: fundo marinho com texto verde-limão.
- **Dias da semana** (desktop): blocos de 52 × 40, raio 10. Marcado: marinho com texto verde-limão.
- **Toggle:** 40 × 24, bolinha de 18. Ligado: trilho lime e bolinha navy. Desligado: trilho `blue-20` e bolinha branca.
- **Checkbox:** 22 × 22, raio 6. Marcado: lime com ✓ navy.

### Pílula de status
Pill com padding de 10 × 5, bolinha de 6 px e texto 12 Bold.
`Respondido` e `Publicado` → fundo `lime-30`, texto navy · `Pendente` → `alert-14`, texto alerta · `Rascunho` → cinza, texto `text-muted` · `Alterado hoje` → navy, texto lime.

### Barra de abas do aluno (`Tab bar aluno`)
390 × 84, fundo branco, borda superior de 1 px `blue-12`. Quatro abas: **Hoje** (halter), **Semana** (calendário), **Progresso** (gráfico), **Ficha** (questionário). Aba ativa com fundo lime, raio 14 e rótulo Bold. Ícones de 24 px.

### Menu lateral do personal (`Sidebar personal`)
264 px, fundo marinho, padding de 20. Logo no topo. Itens: **Alunos**, **Montar treino**, **Código de vínculo**, **Modelos de treino**, **Relatórios** (ícone de 22 e texto Manrope SemiBold 15 cinza). Item ativo com fundo lime, raio 12 e texto e ícone navy. Cartão do perfil no rodapé (fundo azul secundário, avatar de 40).

### Barra de status
Só para os mocks (o sistema desenha a real). Existe nas versões `Escura` e `Clara`.

---

## 4. Telas

Os PNGs estão em `screens/`. Os dados mostrados são fictícios.

### 📱 Aluno — mobile

#### 01 · Boas-vindas — UC-01
![](screens/aluno-mobile/01-boas-vindas.png)
- Fundo marinho com a ilustração `hero-aluno` nos 600 px de cima e um degradê do transparente para o marinho (de 25% a 68% da altura).
- Bloco de baixo: logo, título, subtítulo, botões **Sou aluno** (Primário) e **Sou personal trainer** (Contorno claro), link "Já tem conta? **Entrar**".
- RN-01.1: escolher o perfil só navega, não cria nada. RN-01.2: usuário logado vai direto ao painel.
- Erro E-01.1: mensagem genérica e "Tentar novamente".

#### 02 · Cadastro do aluno com código — UC-05
![](screens/aluno-mobile/02-cadastro-aluno.png)
- Campos: Nome completo, E-mail, Senha (ajuda: "Mínimo 8 caracteres, com letras e números", RN-02.2) e **Código do seu personal** (campo de destaque).
- O código é pedido também no login com Google (UC-05, passo 3 do fluxo alternativo): depois do Google, mostrar uma etapa só com o campo de código.
- **Checkbox obrigatória** "Li e aceito os Termos de uso e a Política de privacidade" (RN-02.7). Sem ela, o botão "Criar conta" fica desabilitado. **Não desenhada no Figma.** Guarda versão e data do aceite.
- Erros: E-05.1 "Código inválido. Confirme com seu personal." · E-05.2 "Este código não está mais ativo. Solicite o novo código ao seu personal." · E-05.3 e E-05.4: o e-mail já existe (E-05.4 sem revelar o perfil) · E-02.4 lista de requisitos da senha que faltam.
- Depois de criar a conta: tela "Confirme seu e-mail" (UC-02-A, **não desenhada**) e depois o questionário.

#### 03 · Questionário — UC-07
![](screens/aluno-mobile/03-questionario.png)
- Cabeçalho marinho com passo e barra de progresso. Formulário num painel cinza com raio de 28 no topo. A tela rola (altura total de 1330 px).
- Campos e validações (RN-07): Peso 20 a 300 kg com uma casa decimal · Altura 100 a 250 cm · Data de nascimento (idade calculada) · Objetivo (chips, um só) · Dias por semana 1 a 7 · Tempo por treino 30/45/60/90 min · Nível · Lesões ou restrições (opcional, até 1000 caracteres) · Problemas de saúde (múltipla escolha, lista editável) e equipamentos disponíveis (múltipla escolha, RN-07). **Não estão no mock do Figma; incluir na próxima revisão.** Ao salvar, o peso também entra no histórico de medidas (RN-07.6).
- **Aviso médico** (RN-07.3): aparece quando há texto em lesões ou algum problema de saúde marcado.
- **Checkbox única de consentimento** (RN-07.2 e RN-08.2). Uma só, cobrindo dados de saúde e compartilhamento com o personal. Texto proposto, em validação: "Autorizo o uso dos meus dados de saúde e corporais e o compartilhamento com meu personal para a montagem do meu treino (LGPD, art. 11)." Obrigatória: sem ela o botão "Salvar respostas" fica desabilitado (E-07.4), e o personal não consegue montar treino para ela (E-10.5). Pode ser revogada depois, em "Meu perfil".
- **Mock atual:** a tela 03 tem **uma** checkbox (LGPD). O texto acima ainda precisa ser aplicado no Figma.
- Erros: E-07.1 campo obrigatório vazio · E-07.2 valor fora da faixa (mostrar a faixa) · E-07.3 falha ao salvar sem perder o que foi preenchido.

#### 04 · Treino de hoje — UC-11
![](screens/aluno-mobile/04-treino-de-hoje.png)
- Saudação com avatar e nome do personal.
- **Faixa da semana de domingo a sábado** (RN-10.5). Hoje: fundo marinho. Ponto lime = treino concluído ou de hoje; ponto `blue-30` = treino futuro; sem ponto = descanso.
- **Card do treino do dia** (marinho): dia e nome do treino, nº de exercícios, duração estimada (informada pelo personal, RN-10.11) e recorrência, barra segmentada de progresso, botão **Iniciar treino**.
- Lista na **ordem definida pelo personal**; o aluno não reordena (RN-10.7, RN-11.4). Tags "Substituível" e "Alternativo · motivo" só aparecem quando o personal habilitou (RN-10.10).
- Carga não informada aparece como "sem carga definida" (RN-11.3).
- Estados: sem treino nesta semana → mostrar o treino anterior (RN-11.1). Nenhum treino → "Aguarde seu personal montar seu treino" (E-11.1). Vínculo encerrado → tela de bloqueio (E-11.2). Estes estados **não foram desenhados**.
- A lista rola por baixo da barra de abas; deixe 84 px de padding no fim.

#### 05 · Treino em andamento — UC-12
![](screens/aluno-mobile/05-treino-em-andamento.png)
- **Início:** o botão **Iniciar treino** (tela 04) registra `iniciado_em` e começa o tempo total (RN-12.8). O fim é automático quando todas as séries do dia estão marcadas (RN-12.9). **Estado "não iniciado" e tela de conclusão não desenhados.**
- Topo: "✕ Sair", "Treino B · 2 de 6", tempo total da sessão. Barra segmentada (concluído: lime; atual: lime 50%; futuro: azul).
- **Cronômetro de descanso:** anel de 176 px com traço de 10 px (trilho azul, progresso lime com ponta arredondada) e tempo em Sora 42. Botões **−15s**, **Pular** e **+15s**. Começa sozinho quando o aluno marca uma série; a duração vem do descanso definido pelo personal.
- **Card do exercício atual:** tabela `SÉRIE | ANTERIOR | KG | REPS | ✓`.
  - "Anterior" mostra o que foi feito na última vez.
  - KG e REPS são editáveis e vêm preenchidos com a meta. A carga realizada é registrada (RN-12.5).
  - Linha atual com fundo `lime-18`; série concluída com check lime.
  - Cada marcação é salva na hora (RN-12.3). Desmarcar é permitido no mesmo dia (RN-12.2).
- Comentário por exercício, visível ao personal (RN-12.6).
- Ações: **Relatar dor** (abre a tela 06) e **Substituir** (só aparece se o exercício for substituível, RN-12.7; registra "substituído" no histórico, RN-10.8).
- Regras: só se marca o **dia atual**, com virada às 00h (RN-12.4, E-12.4). Sem conexão: a marcação aparece como pendente e é reenviada sozinha (E-12.1). Treino alterado pelo personal durante a execução: recarregar mantendo as marcações dos exercícios que continuam (E-12.2). No fim: mensagem de treino concluído (**não desenhada**).

#### 06 · Relatar dor ou lesão — UC-16
![](screens/aluno-mobile/06-relatar-dor.png)
- Bottom sheet sobre a tela 05 com overlay `navy-72`, raio 28 no topo e puxador.
- **Onde aconteceu?:** o exercício atual (pré-selecionado) ou "Treino todo".
- **Intensidade:** escala de 0 a 10 com legendas Leve / Moderada / Intensa. Os níveis até o escolhido ficam num degradê do laranja; o escolhido fica em laranja cheio.
- Descrição opcional, aviso "Só o seu personal vê este relato" (RN-16.1), botão **Enviar alerta ao personal**.
- O relato não muda o treino sozinho (RN-16.2) e gera alerta mesmo sem concluir o treino (RN-16.4). Falha de envio: fica pendente e é reenviado (E-16.1).

### 💻 Personal — desktop

#### 07 · Painel do personal — Alunos — UC-08
![](screens/personal-desktop/07-alunos.png)
- Cabeçalho: título, data, busca e **Compartilhar código** (atalho para a tela 10).
- **Indicadores:** alunos ativos, questionários pendentes, alertas de dor abertos (em laranja) e aderência média da semana.
- **Faixa de alerta de dor** (UC-16, RN-16.1): aparece só com alerta aberto. Mostra aluno, nível, exercício, há quanto tempo e o texto do relato, com o botão **Ajustar treino**, que leva à tela 09 daquele aluno.
- **Tabela:** aluno (avatar, nome, objetivo/frequência ou "Dor relatada X/10"), questionário, treino, aderência da semana (barra lime ≥ 70%, laranja abaixo), última atividade, "Ver aluno →".
- Só aparecem vínculos ativos (RN-08.3). Conclusão de treino **não notifica** o personal; ele vê aqui (RN-12.3).

#### 08 · Detalhe do aluno + questionário — UC-08, UC-09
![](screens/personal-desktop/08-detalhe-do-aluno.png)
- Cabeçalho do aluno com **Desvincular** (pede confirmação; RN-08.1: o personal perde o acesso ao histórico) e **Montar treino**.
- Abas: Resumo · Treino atual · Histórico e cargas · Observações privadas (só **Resumo** foi desenhada).
- **Alerta de saúde** (RN-09.1): card com borda laranja que lista a restrição e o relato recente, com o checkbox **"Li e considerei este alerta"**, obrigatório antes de publicar o treino.
- **Questionário** em blocos: peso, altura, **IMC** (calculado, com o aviso "Apoio, não diagnóstico", RN-09.2), objetivo, disponibilidade, equipamentos e data da última atualização. Questionário não respondido: "Aguardando resposta do aluno" (E-09.1).
- Coluna direita: gráfico de **carga realizada** por semana (barras; a semana atual em lime), **aderência** ("3 de 4 treinos" da semana), **observações privadas** (card marinho, visível só para o personal). As observações aparecem só enquanto o aluno tiver o consentimento vigente (RN-08.2). Sem consentimento, o card mostra "Aluno não autorizou o compartilhamento" e o personal não consegue criar nem publicar treino (E-10.5).
- **Duração estimada × real** (RN-12.10): em cada treino do histórico, "Estimado 50 min · Real 47 min" (`planos_dias.duracao_min` e `sessoes_treino.duracao_real_min`).
- **Comentários do aluno (UC-22), não desenhados no Figma.** Layout em texto: na aba "Treino atual", cada exercício com comentário mostra um ícone de comentário com contador. Ao abrir, aparece o texto do aluno, a data do treino e uma caixa "Responder" (máx. 500 caracteres). Depois de respondido, a resposta aparece abaixo do comentário com a data. O aluno vê a resposta na tela 05, no próprio exercício. Estados: sem comentários (texto "Nenhum comentário neste treino"), respondido, pendente (ponto laranja até responder). A notificação ao aluno sobre a resposta é **a validar** (RN-22.2).

#### 09 · Montar treino semanal — UC-10
![](screens/personal-desktop/09-montar-treino.png)
- Cabeçalho com status (Rascunho / Publicado), **Salvar rascunho** e **Publicar treino**.
- **Configuração:** dias da semana (de domingo a sábado), **duração do treino do dia** em minutos (campo de 5 a 240, obrigatório para publicar, RN-10.11), "Manter este treino por" (1, 4, 8 semanas ou "até alterar"), período de validade e aviso de que, no fim do prazo, volta ao treino padrão publicado imediatamente anterior, e o personal é avisado (RN-10.9). A vigência começa na **data da publicação**, não no início da semana (RN-10.12). **Campo de duração não está no mock; incluir.**
- **Aviso de restrição:** aparece se o aluno tem alerta não confirmado. "Publicar" só funciona depois da confirmação na tela 08 (RN-09.1).
- **Editor do dia:** abas por dia. Cada linha tem alça de arrastar (a ordem é do personal, RN-10.7), nº, exercício com miniatura, séries, reps/tempo, carga em kg (opcional, aceita decimal, RN-10.2), descanso e o toggle **Substituível** (RN-10.10). Exercício substituível mostra as alternativas abaixo da linha. No fim, "+ Adicionar exercício da biblioteca".
- **Biblioteca de exercícios:** busca, filtros por grupo e itens com miniatura e "+".
- **Criar versão alternativa** (RN-10.8): ajuste da tela. Em vez de um toggle único, são **quatro motivos** em chips de seleção única: **Lesão · Dor · Restrição · Problema de saúde**. Ao escolher, o plano é marcado como alternativo e vinculado ao treino padrão.
- **Atalhos:** Duplicar semana anterior, Salvar como modelo (UC-19).
- Validações: E-10.1 dia sem exercício (destacar a aba do dia). Duração vazia ou fora de 5 a 240 bloqueia a publicação (RN-10.11). Aluno sem consentimento vigente bloqueia criar, editar e publicar (E-10.5) · E-10.2 valor inválido no campo · E-10.3 falha ao publicar mantém o rascunho · E-10.4 aluno desvinculado durante a edição. Publicado = visível na hora para o aluno (RN-10.3); rascunho não aparece para ele (RN-10.6).

#### 10 · Código de vínculo — UC-04
![](screens/personal-desktop/10-codigo-de-vinculo.png)
- Card marinho com o código em 8 blocos (`XXXX–XXXX`), **Copiar código** e **Ocultar**. O padrão é oculto (`•••• ••••`, botão "Revelar"); a tela mostra o estado revelado.
- Ilustração `hero-personal` à direita. Passo a passo em 3 cards.
- **Gerar novo código:** abre uma confirmação (**modal não desenhado**) explicando que o código atual para de funcionar para novos vínculos e os alunos atuais continuam vinculados (RN-04.5). Falha ao gerar: manter o código anterior e avisar (E-04.1).
- O código tem 8 caracteres alfanuméricos, não sequenciais (RN-04.2). Sugestão: excluir `0/O` e `1/I/L` para evitar confusão ao ditar.

### Telas novas e de texto (não desenhadas no Figma)

As telas abaixo foram definidas nos casos de uso. Estão descritas em texto para implementação. Desenhar no Figma antes do desenvolvimento final.

#### Meu perfil — ambos os papéis — UC-17
Aba **"Meu perfil"** no menu do aluno (ícone de perfil no cabeçalho da aba Ficha, pois a barra tem quatro abas) e no rodapé do menu do personal. Lista de seções, cada uma com seu botão:
- **Dados:** nome (editável) e foto ou iniciais.
- **Alterar senha:** pede a senha atual, a nova e a confirmação. Ao salvar, encerra as outras sessões (RN-14.4).
- **Alterar e-mail:** pede a senha atual e o novo e-mail. Envia confirmação ao **novo** endereço. Até confirmar, o e-mail antigo continua valendo (RN-17.3). **Regras a validar (V-DM-20).**
- **Exportar meus dados:** gera arquivo com os dados do titular. Limite de uma exportação a cada 24 h.
- **Sair:** encerra a sessão atual.
- **Excluir conta:** modal de confirmação com a consequência descrita (RN-15.3: 30 dias de carência). Para o personal, avisa sobre os alunos vinculados (RN-15.2).
- **Trocar personal (só aluno), sub-aba:** campo de **novo código do personal** (mesmo padrão da tela 02). Sem código válido, não encerra o vínculo atual (UC-06). Ao confirmar, encerra o vínculo atual e cria o novo na mesma transação.
- **Consentimento (só aluno):** mostra o status do consentimento de saúde e compartilhamento, com o botão "Revogar". Revogar oculta as observações do personal e bloqueia a montagem de treino (V-DM-21, a validar).

Estados: confirmação de e-mail pendente, código inválido ou revogado (E-05.1 e E-05.2), erro de senha atual.

#### Progresso do aluno — UC-21
Aba **Progresso** (barra de abas do aluno):
- Seletor de medida: **Peso · Cintura · Quadril · Braço · Coxa** (lista proposta, V-DM-17).
- Gráfico de linha da medida escolhida, com o histórico de registros embaixo, em lista (data e valor). A lista é o "histórico" pedido.
- Botão **Registrar medida**: tipo, valor (kg ou cm) e data (padrão hoje; pode ser retroativa). O peso do questionário aparece como origem "Questionário".
- Cartão de **aderência** das últimas semanas (treinos concluídos de planejados).
- Estado vazio: "Registre sua primeira medida para ver a evolução."

#### Relatórios do personal — UC-20
Item **Relatórios** do menu lateral. Aderência por semana de todos os alunos ativos (tabela e barra lime ≥ 70%, laranja abaixo) e carga por exercício de um aluno escolhido. Só alunos com vínculo ativo e consentimento vigente (RN-08.2).

#### Modelos de treino — UC-19
Item **Modelos de treino** do menu lateral. Lista de modelos salvos (nome, nº de dias, duração média). Ações: criar a partir de um treino, usar em um aluno (copia para um rascunho) e excluir modelo.

#### Biblioteca do personal — exercício próprio — UC-18
Na biblioteca da tela 09, botão **"+ Criar exercício"**: nome, grupo muscular (lista fechada) e equipamento, e imagem opcional. Vídeo não faz parte desta versão. Exercícios pré-prontos aparecem na mesma lista, marcados como da plataforma, e não podem ser editados.

---

## 5. Assets

### 5.1 Logo — `assets/logo/`

| Arquivo | Uso |
|---|---|
| `elofit-marca.svg` | Símbolo (duas setas em verde-limão), 48 × 48. Favicon, avatar de marca |
| `elofit-marca@4x.png` | Símbolo em PNG transparente, 192 × 192 |
| `elofit-lockup-fundo-escuro.svg` / `@3x.png` | Símbolo + "EloFit" branco sobre marinho (com fundo) |
| `elofit-lockup-fundo-claro.svg` / `@3x.png` | Símbolo + "EloFit" marinho sobre branco (com fundo) |
| `elofit-lockup-transparente.svg` / `@3x.png` | Símbolo + "EloFit" marinho, sem fundo |

- O nome "EloFit" está convertido em contorno (não depende da fonte).
- Área de proteção: no mínimo a altura de uma seta em volta do logo. Tamanho mínimo do símbolo: 24 px.
- Não trocar a cor do símbolo. Sobre fundo claro, use o símbolo verde-limão só junto com o nome marinho.

### 5.2 Ícones — `assets/icons/`
Desenho próprio, traço arredondado, viewBox de 48 (traço de 4 = 2 px em 24). Cor via `currentColor`.

| Arquivo | Significado | Onde |
|---|---|---|
| `dumbbell.svg` | Treino | Aba "Hoje", menu "Montar treino", card do dia, exercícios sem miniatura |
| `timer.svg` | Cronômetro / descanso | Tempo total no treino em andamento |
| `dor.svg` | Dor / lesão / alerta de saúde | Relatar dor, alertas, aviso médico |
| `codigo.svg` | Código de vínculo | Campo de código, menu, card do código |
| `questionario.svg` | Questionário | Aba "Ficha", cabeçalho do questionário, card do questionário |
| `alunos.svg` | Alunos | Menu "Alunos", indicador de alunos ativos |
| `calendario.svg` | Semana / modelos | Aba "Semana", menu "Modelos de treino" |
| `progresso.svg` | Progresso / relatórios | Aba "Progresso", menu "Relatórios", gráfico de carga |
| `substituir.svg` | Substituição de exercício | Tag "Substituível", alternativas no editor |

Tamanhos usados: 12–16 px (inline, tags), 20–24 px (navegação, títulos), 26–28 px (destaques).
Ícones que aparecem como caractere de texto no mock e precisam de um ícone de biblioteca (ex.: Lucide) no mesmo estilo: busca 🔍, cadeado 🔒, comentário 💬, voltar ←, fechar ✕, check ✓, seta ▾, alça ⋮⋮.

### 5.3 Ilustrações e imagens

| Arquivo | Tamanho | Uso | Recorte |
|---|---|---|---|
| `illustrations/hero-aluno.png` | 1024 × 1536 | Fundo da tela 01 | `object-fit: cover`, ancorado no topo, com degradê marinho por cima |
| `illustrations/hero-personal.png` | 1024 × 1536 | Lateral da tela 10 e futuras telas de cadastro e login do personal | `cover`, raio 28 |
| `avatars/avatar-ana.png` | 1024 × 1024 | Exemplo: aluna Ana Souza | Círculo |
| `avatars/avatar-lucas.png` | 1024 × 1024 | Exemplo: aluno Lucas Pereira | Círculo |
| `avatars/avatar-carlos.png` | 1024 × 1024 | Exemplo: personal Carlos Mendes | Círculo |
| `exercises/agachamento-livre.png` | 1536 × 1024 | Miniatura do exercício | `cover`, raio 10–12 |
| `exercises/leg-press-45.png` | 1536 × 1024 | Miniatura do exercício | `cover`, raio 10–12 |
| `exercises/afundo-halteres.png` | 1536 × 1024 | Miniatura do exercício | `cover`, raio 10–12 |

- Todas foram geradas por IA para este projeto, em estilo ilustrado com tons de marinho e verde-limão. Mantenha esse estilo se forem criadas novas imagens.
- **Avatares são só para exemplo.** No produto real, use a foto do usuário ou, sem foto, o avatar de iniciais (círculo azul secundário com iniciais em verde-limão).
- Os PNGs são grandes (0,9 a 1,9 MB). **Converta para WebP/AVIF** e gere tamanhos menores: miniaturas a 128 px (@2x), avatares a 96 px, heroes a 780 px de largura.
- Ponto de atenção: `avatar-ana.png` tem uma pequena bandeira do Brasil na roupa.

---

## 6. Comportamento geral

- **Responsividade:** as telas do aluno são mobile-first (de 360 a 430 px). As telas do personal foram desenhadas para 1440 px; abaixo de 1024 px, o menu lateral vira gaveta e as colunas laterais vão para baixo do conteúdo. A versão mobile do personal **não foi desenhada**.
- **Conexão:** marcar exercícios deve tolerar queda de conexão: fila local com reenvio enquanto a página estiver aberta (ver `architecture.md`, seção 12). Indicador de "pendente" na série.
- **Feedback:** salvamentos mostram toast de confirmação (não desenhado). Ações destrutivas (desvincular, excluir treino, gerar novo código, excluir conta) sempre pedem confirmação em modal.
- **Movimento:** cronômetro com animação linear no anel. Bottom sheet sobe em 250 ms (ease-out). Check da série com leve escala (1 → 1,1 → 1). Respeitar `prefers-reduced-motion`.
- **Modo escuro:** citado na seção 6 dos casos de uso; **não desenhado**. Os tokens semânticos em `tokens.css` já separam `--bg-*`, `--surface`, `--text-*` para isso.
- **Notificações:** todos os avisos por e-mail. O alerta de dor também aparece na faixa de alerta do painel do personal (tela 07). Sem push.

---

## 7. Fora deste handoff e pontos em aberto

**Telas não desenhadas (previstas nos casos de uso):**
- Login do aluno e do personal; cadastro do personal (UC-02, UC-03)
- Confirmar e-mail e reenvio (UC-02-A); recuperar senha (UC-14)
- Abas "Treino atual", "Histórico e cargas" e "Observações privadas" do detalhe do aluno
- Semana do aluno; treino concluído; estado "não iniciado" da tela 05
- Modais: gerar novo código, desvincular, excluir treino
- "Meu perfil" e "Trocar personal" (UC-17, UC-06): ver seção 4 acima
- Progresso do aluno (UC-21); relatórios (UC-20); modelos de treino (UC-19); criar exercício (UC-18)
- Resposta do personal ao comentário do aluno (UC-22): ver tela 08
- Excluir conta (UC-15)
- Versão mobile do personal

**Ajustes conhecidos no Figma:**
- Botões de alerta com texto branco têm contraste insuficiente (ver 2.2).
- No mock da tela 04, o último card fica parcialmente atrás da barra de abas (é rolagem, não erro).
- **Tela 03:** trocar a checkbox LGPD pela checkbox única com o texto de consentimento; incluir problemas de saúde e equipamentos.
- **Tela 02:** incluir a checkbox de Termos de uso e Política de privacidade (RN-02.7).
- **Tela 05:** incluir o botão "Iniciar treino" e o estado antes do início.
- **Tela 09:** incluir o campo de duração do treino (min); trocar o toggle de versão alternativa por quatro chips de motivo.
