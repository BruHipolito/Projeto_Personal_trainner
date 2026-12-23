# Roadmap v1 — EloFit

> Plano de implementação da versão 1. Cobre o back-end (`api/`) e o front-end (`web/`), ambos na raiz do projeto.
> Fontes: [use-cases.md](use-cases.md) (regras e casos de uso), [data-modeling.md](data-modeling.md) (banco), [architecture.md](architecture.md) (arquitetura e ordem de implementação) e [design/HANDOFF.md](design/HANDOFF.md) (telas e comportamento visual).
> Status: **proposta para validação.**

## Quadro de status

Atualizado em 2026-12-23. "Pronto" só vale quando o critério da fase (§3) é verificado. Código escrito sem essa verificação aparece como "parcial" ou "implementado".

| Fase | Situação | Feito | Falta para "pronto" |
|---|---|---|---|
| 0 · Fundação | Concluída (2026-12-23) | API e web base (`7672eb7`…`492d075`); marco em `6034ce1`. Depois: pasta e passo de testes de permissão (`c0a9b9e`); estados de §1.4 testados, hook `useSaudeApi` (TanStack Query), ícones e logo usados (`293813e`). Comparação visual movida para a Fase 1. | Nada. Critérios de pronto atendidos: CI verde (run `51327197672`, commit `ab4102d`) e aprovação visual do catálogo contra o Figma (2026-12-23) |
| 1 · Identidade e entrada | Parcial | Back-end completo: cadastro, confirmação, login, refresh, logout, troca e recuperação de senha, limites, Google, tabelas e testes de segurança. Web: telas 01 e 02, login, cadastro do personal, confirmações, recuperação, painel do personal e "Meu perfil" (commits `f8d5371`, `68bc946`, `6a653bc`) | Fluxo de ponta a ponta nos dois perfis não verificado (sem MySQL local; CI não executado); matriz de permissões da fase não existe; seis telas sem desenho no Figma (provisórias); testes de web das telas novas; campo de confirmação de senha (decisão pendente); comparação visual das telas no CI (movida da Fase 0) |
| 2 a 10 | Não iniciadas | — | — |

---

## 0. Estrutura e stack

| Projeto | Pasta | Stack |
|---|---|---|
| Back-end | `api/` | Node.js, TypeScript, Express, Prisma, MySQL 8, Zod, Vitest, Supertest |
| Front-end | `web/` | React, Vite, TypeScript, TanStack Query, React Hook Form, Zod, Vitest, Playwright |
| Documentação | `specs/` | Esta pasta. Mudanças de regra começam aqui, antes do código. |

Ordem de dependência entre fases: cada fase só começa quando a anterior está em **"pronto"** (§2). Front e back avançam em paralelo dentro de uma fase, sempre com o contrato da API (`architecture.md` §7.2) fechado antes.

---

## 1. Regra de ouro: design idêntico ao protótipo

**Todo o front-end deve reproduzir o protótipo do Figma de forma idêntica**, incluindo layout, cores, tipografia, espaçamentos, animações, transições e comportamento de interação. Nenhuma tela ou componente é considerado pronto sem passar pelas regras abaixo.

### 1.1 Fonte da verdade

- O **Figma** (link em `design/HANDOFF.md`) e os PNGs em `specs/design/screens/` são a referência visual.
- Os valores de design vêm **somente** de `specs/design/tokens/tokens.css` (ou `tokens.json`). Não se escreve cor, fonte, raio ou espaçamento literal no código. Se um valor faltar, o token é criado primeiro no Figma e depois em `tokens.css`.
- Fontes: Sora (títulos e números) e Manrope (texto), conforme a tabela de tipografia do HANDOFF §2.3.
- Ícones e logo vêm de `specs/design/assets/`. Não se redesenha ícone no código.

### 1.2 Comparação visual obrigatória

- Cada tela é comparada com o PNG `@2x` correspondente em duas larguras: **390 px** (aluno, mobile) e **1440 px** (personal, desktop).
- Ferramenta: Playwright com captura de tela e comparação de pixels, executada no CI.
- Critério: diferença de pixels até **0,5%** na área da tela. Acima disso, o build falha.
- Telas e estados sem PNG (ver §4) só entram no CI depois de o Figma ser atualizado com eles.

### 1.3 Animações, transições e interação (valores do HANDOFF)

Estes valores são obrigatórios. Não são sugestões.

| Elemento | Comportamento | Origem |
|---|---|---|
| Bottom sheet (relatar dor, demais sheets) | Sobe em **250 ms**, curva `ease-out`. Overlay `navy-72`. | HANDOFF §6, tela 06 |
| Anel do cronômetro de descanso | Animação **linear**, trilho `blue`, progresso `lime` com ponta arredondada. | HANDOFF §6, tela 05 |
| Check de série concluída | Escala **1 → 1,1 → 1** ao marcar. | HANDOFF §6 |
| Botão, estado hover | Escurece **6%**. | HANDOFF §3 |
| Botão, estado pressionado | Escala **0,98**. | HANDOFF §3 |
| Botão, estado desabilitado | Opacidade **40%**, sem ponteiro. | HANDOFF §3 |
| Botão, estado carregando | Spinner no lugar do rótulo, **largura mantida**. | HANDOFF §3 |
| Movimento reduzido | Com `prefers-reduced-motion`, as animações acima são removidas ou reduzidas a troca instantânea. | HANDOFF §6 |

### 1.4 Estados de componente

Todo componente implementa **todos** os estados do HANDOFF §3, mesmo os que não foram desenhados: hover, foco visível, pressionado, desabilitado, carregando, erro. Estados de tela também são obrigatórios: vazio, carregando, erro, sem conexão (`use-cases.md` §E-xx).

### 1.5 Dinâmica de UI e UX

- **Ações destrutivas** (desvincular, excluir treino, gerar novo código, excluir conta) sempre pedem confirmação em modal.
- **Salvamentos** mostram toast de confirmação.
- **Marcação de série** é salva na hora (RN-12.3). Se a conexão cair, a série aparece como **pendente** e é reenviada (E-12.1).
- **Campo de código** (HANDOFF §3) usa máscara `XXXX-XXXX` e fundo marinho.
- **Botão primário** é um por tela (HANDOFF §1, princípio 2).
- **Laranja** só para saúde e pendência (HANDOFF §1, princípio 3).

### 1.6 Exceções documentadas

Estas divergências do protótipo são decisões já tomadas e não precisam de aprovação:

1. **Texto dos botões de alerta:** marinho sobre laranja, e não branco (HANDOFF §2.2, contraste WCAG). O Figma será atualizado.
2. **Borda dos campos:** 18% de azul secundário, igual ao Figma (`--border-field`).

Qualquer outra divergência exige: (a) atualização do Figma primeiro, (b) atualização deste roadmap, (c) só então o código.

### 1.7 Checklist de revisão de pull request de front-end

- [ ] Nenhum valor literal de cor, fonte, raio ou espaçamento (somente tokens).
- [ ] Comparação visual do PNG passou nas larguras 390 e 1440 px.
- [ ] Animações e tempos conferem com §1.3.
- [ ] `prefers-reduced-motion` respeitado.
- [ ] Todos os estados de §1.4 implementados e testados.
- [ ] Ações destrutivas com modal; salvamentos com toast.
- [ ] Teste de acessibilidade (teclado e leitor de tela) nas telas da fase.

---

## 2. Definição de pronto (DoD) por fase

Uma fase está pronta quando **todos** os itens abaixo são verdadeiros:

1. Endpoints da fase implementados, com schemas Zod estritos (`.strict()`) e códigos de erro de `architecture.md` §7.4.
2. Regras de negócio da fase cobertas por testes unitários de domínio e de aplicação.
3. Linhas da matriz de permissões (`use-cases.md` §3) que a fase afeta cobertas em `api/test/permissoes/`.
4. Telas da fase implementadas e aprovadas na comparação visual (§1.2 e §1.7).
5. Fluxos E2E da fase passando (Supertest no back, Playwright no front).
6. Nenhum dado de saúde em log, e-mail ou resposta de outro usuário (`architecture.md` §5.7).
7. Migração Prisma aplicada e revisada, com índices da `data-modeling.md` da fase.

---

## 3. Fases de implementação

### Fase 0 — Fundação

**Objetivo:** projetos vazios que compilam, testam e publicam, com as regras de arquitetura já verificadas.

**Back (`api/`)**
- [x] Estrutura de pastas de `architecture.md` §4.2.
- [x] Configuração validada com Zod (`configuracao/env.ts`): falha ao iniciar se faltar variável.
- [x] Express com `helmet`, CORS restrito à origem do front, `requestId`, logger Pino com redação de dados sensíveis.
- [x] Tratamento de erro em Problem Details (RFC 9457) com `code` estável.
- [x] Prisma com MySQL 8. Migração inicial criada, com o schema completo (não vazia). Docker não está disponível localmente; a migração é verificada só no CI.
- [x] `eslint-plugin-boundaries` configurado. Violação quebra o build.
- [x] Rotas `/saude` e `/saude/pronto`.

**Front (`web/`)**
- [x] Vite + React + TypeScript em modo estrito.
- [x] `tokens.css` e fontes importados. Teste que falha se houver cor literal fora de tokens.
- [x] Roteamento e cliente HTTP único (`architecture.md` §12).
- [x] TanStack Query: provedor e hook `useSaudeApi` (consulta `/saude`, com teste). Nenhuma tela o usa ainda.
- [x] Componentes base: Botão, Campo, Chip, Segmento, Checkbox, Toggle, Pílula de status, Toast, Modal, Bottom sheet. Estados de §1.4 testados (hover, foco, pressionado, desabilitado, carregando, erro). Hover e pressionado de chip, segmento e toggle seguem a regra do botão, porque o HANDOFF não os descreve.
- [x] Ícones da pasta `assets/icons/` (9 ícones) e logo em `assets/logo/` usados no catálogo.
- [x] Página de catálogo de componentes existe e foi aprovada visualmente contra o Figma pelo responsável (2026-12-23).

**CI (`.github/workflows/`)**
- [x] lint → typecheck → testes unitários → build (`api` e `web`).
- [x] Testes de integração com MySQL em serviço: executados com sucesso no CI (run `51327197672`).
- [x] Testes de permissão: pasta `api/test/permissoes/` e passo no CI criados. Ainda sem linhas da matriz (começam na Fase 1).
- [x] Comparação visual no CI: movida para a Fase 1 (ver abaixo). Não faz parte do pronto da Fase 0.

**Pré-requisito de design:** nenhum.

**Pronto quando:** CI verde em branco; catálogo de componentes aprovado visualmente contra o Figma.

---

### Fase 1 — Identidade e entrada

**Objetivo:** cadastro, confirmação de e-mail, login, sessão e recuperação de senha, para personal e aluno.

**Casos de uso:** UC-01, UC-02, UC-02-A, UC-03, UC-13, UC-14, UC-17 (trocar senha e e-mail).

**Back**
- [x] `Usuario`, `Sessao`, `Email`, `SenhaPlana` (política RN-02.2), `HashSenha` (bcrypt, custo 12).
- [x] Cadastro de personal e de aluno (sem código ainda: o código de aluno entra na Fase 2).
- [x] Confirmação de e-mail com token de uso único, hash SHA-256, validade de 24 h.
- [x] Login com bloqueio após 10 falhas (RN-03.1, 15 min) e resposta uniforme (RN-03.3).
- [x] JWT de 10 min, refresh rotativo com detecção de reuso, `sid` conferido no banco (`architecture.md` §5.6).
- [x] Logout, troca de senha que revoga todas as sessões, recuperação de senha (30 min).
- [x] Limites por IP (`architecture.md` §5.5).
- [x] Login com Google (`/auth/google`) e regra RN-02.6 (senha antes de vincular Google).
- [x] Tabelas: `usuarios`, `tokens_acao`, `sessoes`, `refresh_tokens`, `termos_aceites`.
- [x] Testes de segurança: reuso de refresh, bloqueio, enumeração de contas.

**Web** (telas sem desenho no Figma são provisórias até aprovação)
- [x] UC-01: tela 01 de boas-vindas (aluno, mobile). [x] Tela de escolha de perfil.
- [x] Cadastro do aluno sem código: tela 02, sem o campo de código e com a checkbox de termos.
- [x] Login de aluno e de personal (provisório).
- [x] Cadastro de personal (provisório).
- [x] Telas de confirmação de e-mail e de recuperação de senha (provisórias).
- [x] Tela de primeiro acesso do personal: **painel vazio com a mensagem para compartilhar o código** (`use-cases.md` UC-02 passo 6) (provisória; o código em si é da Fase 2).
- [x] "Meu perfil": trocar senha e trocar e-mail (provisório).
- [ ] Testes de web das telas novas (guarda de rota, mapeamento de erros do login).
- [ ] CI: comparação visual das telas (movida da Fase 0). Capturas de referência do Figma e Playwright.
- [ ] Campo de confirmação de senha: decisão pendente.

**Pré-requisito de design (Figma antes de codificar):**
- Login do aluno e do personal.
- Cadastro do personal.
- Confirmação de e-mail e reenvio.
- Recuperação de senha.
- Tela 02 com a checkbox de termos (RN-02.7).
- "Meu perfil" (UC-17).

**Pronto quando:** cadastro → confirmação → login → sessão renovada → logout funcionam nos dois perfis; matriz de permissões da fase passando.

---

### Fase 2 — Vínculo

**Objetivo:** o personal tem um código, o aluno entra com ele, e o personal gerencia seus vínculos.

**Casos de uso:** UC-04, UC-05, UC-06, UC-08 (lista e desvincular), UC-17 (trocar personal).

**Back**
- `Personal`, `CodigoVinculo` (8 caracteres, alfabeto sem 0/O/1/I/L, `UNIQUE` global, nunca reutilizado).
- `Vinculo` com `encerrar` e evento `VinculoEncerrado`. Um vínculo ativo por aluno (tabela auxiliar `vinculos_ativos`, ver `data-modeling.md` §3.3.1).
- Gerar novo código revoga o anterior, sem desvincular alunos (RN-04.5).
- Cadastro de aluno com código (UC-05), incluindo fluxo Google com etapa de código (E-05.7).
- Troca de personal com código do novo personal, na mesma transação (UC-06).
- Desvincular aluno com `PoliticaAcessoAluno` (RN-08.1).
- Lista de alunos ativos (RN-08.3).

**Web**
- Tela 10: código de vínculo, oculto por padrão, com revelar, copiar e ocultar. Modal de gerar novo código.
- Tela 02: campo de código com máscara `XXXX-XXXX` e estados de erro E-05.1 a E-05.3.
- Etapa de código após login Google.
- Tela 07 (lista de alunos), versão reduzida: tabela com vínculos ativos. Indicadores e faixa de alerta entram na Fase 6.
- Modal de desvincular (com confirmação).
- "Meu perfil" (aluno): trocar personal (sub-aba com campo de código).

**Pré-requisito de design:** modais de gerar novo código e de desvincular; sub-aba "Trocar personal" em "Meu perfil".

**Pronto quando:** personal gera código → aluno cadastra com ele → aparece na lista do personal → personal desvincula → aluno perde acesso no próximo request.

---

### Fase 3 — Anamnese

**Objetivo:** o aluno responde ao questionário e o personal vê o resumo.

**Casos de uso:** UC-07, UC-09.

**Back**
- `Questionario` (versão incrementada a cada alteração), `ProblemaSaude`, `Equipamento`.
- `Consentimento` de dados de saúde e compartilhamento. Obrigatório para salvar (E-07.4). Revogável.
- Salvar com peso grava medição `PESO` com origem `QUESTIONARIO` (RN-07.6, regra de substituição no mesmo dia de `use-cases.md` RN-21.1).
- Cálculo de idade e IMC (derivados, não persistidos).
- Alerta de saúde derivado (RN-09.1).
- Notificação ao personal quando o questionário é respondido ou alterado (e-mail, Fase 7).

**Web**
- Tela 03 (questionário, mobile): cabeçalho marinho com passo e progresso, painel cinza com raio 28, campos e chips do HANDOFF §4.
- Checkbox única de consentimento (texto do HANDOFF §4, tela 03). Botão "Salvar respostas" desabilitado sem ela.
- Aviso médico (RN-07.3).
- Tela 08, bloco de questionário e alerta de saúde com checkbox "Li e considerei" (RN-09.1).

**Pré-requisito de design:** tela 03 atualizada no Figma (campos de problemas de saúde, equipamentos e checkbox única), conforme HANDOFF §7.

**Pronto quando:** aluno preenche e salva → personal vê resumo com IMC e alerta → peso aparece no histórico.

---

### Fase 4 — Treinamento

**Objetivo:** o personal monta, publica e versiona treinos semanais, com biblioteca de exercícios.

**Casos de uso:** UC-10, UC-18, UC-19.

**Back**
- `Exercicio` (41 pré-prontos por seed de `exercicios-pre-prontos.json`; exercícios próprios do personal com exclusão lógica).
- `Treino` (`planos_treino`, `planos_dias`, `plano_itens`, `plano_item_alternativas`), com tipos PADRAO, ALTERNATIVO e MODELO.
- Regras de domínio: publicar exige ≥ 1 exercício e duração por dia (RN-10.1, RN-10.11); alerta reconhecido antes de publicar (RN-09.1); sem sobreposição de vigência (RN-10.12).
- `ETag` com `row_version` e `If-Match` (E-12.2).
- Publicar dá visibilidade imediata (RN-10.3). Rascunho não aparece para o aluno (RN-10.6).
- Recorrência de N semanas com `base_plano_id` (RN-10.9, decidido).
- Bloqueio sem consentimento vigente (E-10.5).
- Duplicar semana anterior; salvar como modelo; usar modelo com aluno (cópia, RN-19.2).
- Biblioteca com busca e filtro por grupo.

**Web**
- Tela 09 (desktop): cabeçalho com status Rascunho/Publicado, abas por dia, editor com alça de arrastar, séries, reps/tempo, carga, descanso e toggle "Substituível".
- Alternativas de exercício substituível.
- Biblioteca de exercícios com miniaturas (HANDOFF §3, card de exercício).
- Chips de motivo de versão alternativa (lesão, dor, restrição, problema de saúde).
- Modal de excluir treino e modal de salvar como modelo.
- Tela "Modelos de treino" (menu lateral).
- Criar exercício próprio: "+ Criar exercício".

**Pré-requisito de design:** tela 09 com campo de duração e chips de motivo (HANDOFF §7); modal de excluir treino; tela "Modelos de treino"; criação de exercício.

**Pronto quando:** personal monta treino de 4 dias → publica → aluno vê na hora → personal edita e aluno recebe a nova versão → modelo é usado com outro aluno como cópia.

---

### Fase 5 — Execução do aluno

**Objetivo:** o aluno vê o treino do dia, marca séries em tempo real e relata dor.

**Casos de uso:** UC-11, UC-12, UC-16, UC-22 (lado do aluno: ver resposta do personal).

**Back**
- Treino vigente por data, no fuso de Brasília, com fallback para o treino padrão anterior (RN-10.12, RN-11.1, RN-11.5).
- `SessaoTreino`: início ("Iniciar treino"), fim automático quando todas as séries estão marcadas, uma por aluno por dia (RN-12.8, RN-12.9).
- `PUT /aluno/sessoes/:data/series/:serieId` idempotente, com `uuid` gerado pelo cliente (`architecture.md` §9.3).
- Só marca o dia atual (RN-12.4, E-12.4). Desmarcar no mesmo dia (RN-12.2).
- Carga realizada e comentário por exercício (RN-12.5, RN-12.6).
- Substituição de exercício habilitado, registrada como "substituído" (RN-10.10, RN-12.7).
- Relato de dor com intensidade 0 a 10 e alerta só ao personal vinculado (RN-16.1, RN-16.4). Sem texto em e-mail.
- Vínculo encerrado bloqueia novas marcações (E-12.3).

**Web**
- Tela 04 (treino de hoje, mobile): faixa da semana de domingo a sábado, card do treino, lista na ordem do personal.
- Estados: sem treino nesta semana (treino anterior), nenhum treino, vínculo encerrado.
- Tela 05 (treino em andamento): topo com tempo total, barra segmentada, anel de descanso com **animação linear**, tabela de séries com check que **escala 1 → 1,1 → 1**.
- Fila offline de marcações em IndexedDB, com indicador de pendente e reenvio ao voltar a conexão (E-12.1, `architecture.md` §12).
- Recarregar lista preservando marcações quando o treino muda (E-12.2).
- Tela 06 (relato de dor): bottom sheet com animação de **250 ms**, escala de intensidade e aviso "Só o seu personal vê este relato".
- Mensagem de treino concluído.
- Comentário visível no exercício com a resposta do personal (UC-22).

**Pré-requisito de design:** estado "não iniciado" e tela de conclusão da tela 05; estados da tela 04 (sem treino, nenhum treino, vínculo encerrado); resposta do personal no exercício.

**Pronto quando:** aluno inicia treino → marca séries com a rede caindo no meio → recarrega → séries pendentes são enviadas → relato de dor chega ao personal.

---

### Fase 6 — Painel do personal

**Objetivo:** o personal acompanha os alunos, analisa, ajusta treino e responde.

**Casos de uso:** UC-08 (completo), UC-09, UC-16 (painel de alerta), UC-22 (resposta), observações privadas (`use-cases.md` RN-08.2).

**Back**
- Lista de alunos em uma consulta com JOIN, sem N+1 (`architecture.md` §9.2), com situação do questionário, do treino e aderência.
- Painel de alertas abertos (`relatos_dor`, status ABERTO), com alerta atendido ao publicar treino (V-DM-13).
- Detalhe do aluno com auditoria de acesso (`auditoria_acessos`, `architecture.md` §5.8).
- Observações privadas, visíveis só com consentimento vigente.
- Resposta do personal ao comentário, uma por comentário, com edição marcada (RN-22.1).
- Relatórios de aderência por dias e por séries, calculados sob demanda (`data-modeling.md` §6.6). Gráfico de carga por semana.
- Duração estimada × real (RN-12.10).

**Web**
- Tela 07 completa: cabeçalho com busca e "Compartilhar código", indicadores, faixa de alerta de dor (laranja), tabela com aderência (barra lime ≥ 70%, laranja abaixo).
- Tela 08 completa: cabeçalho com Desvincular e Montar treino, abas Resumo, Treino atual, Histórico e cargas, Observações privadas.
- Gráfico de carga com barras e semana atual em lime.
- Aba "Treino atual" com ícone de comentário e contador, caixa "Responder" (500 caracteres).
- Card de observações privadas com estado "Aluno não autorizou o compartilhamento".
- Tela de relatórios (UC-20).

**Pré-requisito de design:** abas "Treino atual", "Histórico e cargas" e "Observações privadas" da tela 08; comentários do aluno (UC-22) no Figma; tela "Relatórios".

**Pronto quando:** aluno relata dor → alerta aparece na faixa do painel → personal ajusta treino → alerta some e aluno vê a alteração; personal responde comentário.

---

### Fase 7 — Notificações

**Objetivo:** e-mails transacionais com entrega garantida e sem dado de saúde.

**Casos de uso:** UC-02-A, UC-14 (envio), UC-10 (aviso de novo treino), UC-16 (alerta), UC-20 (sem notificação, RN-20.4).

**Back**
- Tabela `outbox_eventos` gravada na mesma transação de cada caso de uso (`architecture.md` §8.1).
- Processador disparado pelo cron externo a cada minuto (`POST /internos/processar-eventos`), lote de 50, `FOR UPDATE SKIP LOCKED`.
- Manipuladores idempotentes com `avisos_enviados`.
- Eventos: `CadastroCriado`, `SenhaRedefinicaoSolicitada`, `TreinoPublicado`, `QuestionarioSalvo`, `RelatoDorRegistrado`, `TreinoDevolvidoAoAnterior`.
- Templates de e-mail em pt-BR, sem texto de relato, observação ou questionário.
- Aviso de treino devolvido ao anterior (RN-10.9) uma vez por plano.
- Retenção de eventos processados por 30 dias.
- Alertas de operação: eventos pendentes acima de 100.

**Web**
- Não há tela nova. Confirmar que o fluxo de e-mail leva ao link correto (confirmação e recuperação).

**Pré-requisito de design:** nenhum (e-mails são texto e template, revisados pelo dono do produto).

**Pronto quando:** publicar treino → e-mail chega ao aluno uma vez, mesmo com reprocessamento; relato → e-mail ao personal sem o texto do relato.

---

### Fase 8 — Progresso e perfil completo

**Objetivo:** histórico de evolução do aluno e a área "Meu perfil" completa.

**Casos de uso:** UC-17 (completo), UC-21, UC-20 (relatórios finalizados).

**Back**
- `Medicao`: registro de peso, cintura, quadril, braço e coxa, com data própria e substituição no mesmo dia (RN-21.1). Faixas RN-21.4.
- `GET /aluno/progresso`: medidas e aderência.
- Medições visíveis ao personal com vínculo e consentimento vigentes (RN-21.5).
- Exportação de dados (`GET /conta/exportar`), uma por 24 h, com medições, treinos, execuções e relatos (`architecture.md` §13).
- Revogação de consentimento (`/aluno/consentimento`).
- Alterar nome (`PATCH /conta/nome`, RN-02.4).

**Web**
- Aba "Progresso" do aluno: seletor de medida, gráfico de linha, lista de histórico, botão "Registrar medida", cartão de aderência, estado vazio.
- "Meu perfil" completo: dados, alterar senha, alterar e-mail, exportar, sair, excluir conta, consentimento (aluno).
- Tela de relatórios do personal, com carga por exercício.

**Pré-requisito de design:** "Meu perfil" (UC-17), progresso (UC-21), relatórios (UC-20) e modelos (UC-19) no Figma, conforme HANDOFF §7. Acesso a "Meu perfil" pelo ícone na aba Ficha (decisão já tomada).

**Pronto quando:** aluno registra medida → gráfico atualiza → personal com vínculo vê a medida → exportação gera arquivo com os dados do titular.

---

### Fase 9 — LGPD: exclusão e auditoria

**Objetivo:** exclusão de conta com carência e purga, e rastreabilidade de acessos.

**Casos de uso:** UC-15, RN-15.1 a RN-15.3, `architecture.md` §13.

**Back**
- `DELETE /conta` com confirmação de senha (E-15.1). Encerra vínculos (`CONTA_EXCLUIDA`), revoga sessões, marca `exclusao_solicitada_em`.
- Tarefa `purgar-contas` disparada pelo cron, 30 dias depois (RN-15.3). Apaga ou anonimiza conforme `data-modeling.md` §8.
- Auditoria de acesso de personal a dados sensíveis, com retenção de 1 ano (`auditoria_acessos`).
- Rotina de limpeza de `refresh_tokens` e `outbox_eventos` com mais de 30 dias.
- Documentação de prazo de backups (`architecture.md` §13).

**Web**
- Modal de exclusão de conta com a consequência descrita (30 dias de carência; aviso sobre alunos vinculados para o personal, RN-15.2).

**Pré-requisito de design:** modal de excluir conta (HANDOFF §7).

**Pronto quando:** conta é excluída → acesso bloqueado imediatamente → após 30 dias a purga anonimiza o usuário e apaga os dados de saúde; teste de purga passando.

---

### Fase 10 — Endurecimento e lançamento

**Objetivo:** qualidade, desempenho e publicação.

**Back**
- Matriz de permissões completa: cada linha de `use-cases.md` §3 tem teste (`architecture.md` §6.5). CI falha se uma linha não tiver teste.
- Teste de arquitetura: toda rota tem guard; todo caso de uso que lê dados de aluno chama `PoliticaAcessoAluno`.
- Metas de desempenho de `architecture.md` §9.7, medidas com log de duração.
- `EXPLAIN` nas consultas críticas (§9.2).
- Deploy: Render para a API, com migração `prisma migrate deploy` antes do start. Vercel para o front. Cron externo (cron-job.org) para `/saude` e `/internos/processar-eventos`.
- Métricas e alertas de `architecture.md` §10.3.

**Web**
- Acessibilidade: contraste de texto (exceções de §1.6 incluídas), navegação por teclado, rótulos de leitor de tela.
- Responsividade: tela de aluno de 360 a 430 px; tela de personal abaixo de 1024 px (menu vira gaveta, colunas vão para baixo).
- Estados de erro e sem conexão em todas as telas.
- Dados de exemplo removidos; avatares reais ou iniciais.
- Imagens convertidas para WebP com os tamanhos de `design/HANDOFF.md` §5.3.

**Pré-requisito de design:** versão mobile do personal (ver §4, pendência P2) se for escopo da v1.

**Pronto quando:** checklist de lançamento (§5) completo.

---

## 4. Pendências de design e decisão

Itens que precisam de definição antes ou durante a fase indicada. Não bloqueiam o restante do roadmap.

| # | Item | Fase | Situação |
|---|---|---|---|
| P1 | Telas não desenhadas no Figma (login, cadastro personal, confirmações, recuperação, modais, abas de detalhe, progresso, relatórios, modelos, criar exercício) | 1 a 9 | Listadas em `design/HANDOFF.md` §7. Desenhar antes de codificar a fase. |
| P2 | Versão mobile do personal | 10 | Não desenhada. Decidir se entra na v1. |
| P3 | Modo escuro | Pós-v1 | Citado em `use-cases.md` §6 e não desenhado. Recomendado: fora da v1. |
| P4 | Provedor de MySQL em produção | 10 | Pendente (`architecture.md` §16, V7). |

---

## 5. Checklist de lançamento (v1)

- [ ] Todas as fases de §3 em "pronto".
- [ ] Matriz de permissões 100% coberta e verde.
- [ ] Comparação visual verde em 390 e 1440 px para todas as telas desenhadas.
- [ ] Animações de §1.3 conferidas manualmente em aparelho real.
- [ ] Teste de movimento reduzido passando.
- [ ] Acessibilidade revisada nas telas de aluno e de personal.
- [ ] Migrações aplicadas em produção; rollback só por migração nova (`architecture.md` §10.4).
- [ ] Cron externo ativo; eventos pendentes abaixo de 100.
- [ ] Dados de saúde verificados: nenhum em log, e-mail ou resposta indevida.
- [ ] Documentação de `specs/` atualizada com as decisões tomadas durante a implementação.
