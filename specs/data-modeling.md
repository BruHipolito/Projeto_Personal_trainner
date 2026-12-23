# Modelagem de dados — EloFit

> Proposta para validação. Define tabelas, atributos, tipos, chaves, índices e as regras de negócio que cada campo carrega.
> Fontes: [use-cases.md](use-cases.md) (regras), [architecture.md](architecture.md) (banco e padrões), [design/HANDOFF.md](design/HANDOFF.md) e as telas em `design/screens/` (campos de formulários e dados exibidos).
> Banco: **MySQL 8**, InnoDB, `utf8mb4`, acessado via Prisma.

---

## 0. Convenções

| Tema | Decisão | Motivo |
|---|---|---|
| Chave primária interna | `id BIGINT UNSIGNED AUTO_INCREMENT` | Joins e índices menores (ADR-007). |
| Identificador público | `uuid BINARY(16)`, UUID v7, `UNIQUE` | Não revela volume nem permite enumeração. Exposto na API como texto. |
| Data e hora | `DATETIME(3)` em **UTC** | Evita ambiguidade. A conversão para exibição é feita no front. |
| Data de calendário | `DATE`, calculada no **fuso `America/Sao_Paulo`** pela aplicação | Usada para "dia atual" (RN-12.4) e para o dia da semana (RN-10.5). **Decidido, ver V-DM-4.** |
| Peso e carga | `DECIMAL(5,1)` para peso; `DECIMAL(6,2)` para carga em kg | Precisão decimal exata (RN-10.2 aceita decimal). |
| Enumerações | `ENUM` do MySQL (mapeado para `enum` no Prisma) | Valores fechados e validados pelo banco. |
| Exclusão | Dados de conta: **exclusão física** após carência (RN-15.3). Biblioteca: **lógica** (`excluido_em`), para não quebrar treinos antigos. | LGPD e integridade do histórico. |
| Texto livre | Sempre `VARCHAR` com limite explícito | Limita o tamanho e evita abuso. |
| Dados de saúde | Marcados com **[SAÚDE]** nos comentários | Exigem consentimento (RN-07.2), não entram em logs e não vão em e-mails. |
| Derivados | Não persistidos: IMC, idade, treino vigente, aderência, alerta de saúde, prazo de resposta | Evita inconsistência. Calculados na consulta ou no domínio. |

**Legenda dos comentários:** **[REGRA]** regra de negócio com referência; **[SAÚDE]** dado pessoal sensível (LGPD art. 11); **[DERIVADO]** não gravado; **[AUDITORIA]** registrado para rastreabilidade.

---

## 1. Mapa de entidades

```mermaid
erDiagram
    USUARIOS ||--o{ TOKENS_ACAO : "recebe"
    USUARIOS ||--o{ SESSOES : "possui"
    SESSOES ||--o{ REFRESH_TOKENS : "rotaciona"
    USUARIOS ||--o| PERSONAIS : "é (se papel = PERSONAL)"
    PERSONAIS ||--o{ CODIGOS_VINCULO : "gera"
    PERSONAIS ||--o{ VINCULOS : "tem"
    USUARIOS ||--o{ VINCULOS : "é aluno em"
    VINCULOS }o--|| CODIGOS_VINCULO : "iniciado com"
    USUARIOS ||--o| QUESTIONARIOS : "responde (aluno)"
    QUESTIONARIOS ||--o{ QUESTIONARIO_PROBLEMAS : ""
    PROBLEMAS_SAUDE ||--o{ QUESTIONARIO_PROBLEMAS : ""
    QUESTIONARIOS ||--o{ QUESTIONARIO_EQUIPAMENTOS : ""
    EQUIPAMENTOS ||--o{ QUESTIONARIO_EQUIPAMENTOS : ""
    USUARIOS ||--o{ CONSENTIMENTOS : "concede"
    QUESTIONARIOS ||--o{ RECONHECIMENTOS_ALERTA : "reconhecido por personal"
    PERSONAIS ||--o{ PLANOS_TREINO : "autor"
    USUARIOS ||--o{ PLANOS_TREINO : "recebe (aluno)"
    PLANOS_TREINO ||--o{ PLANOS_DIAS : "tem"
    PLANOS_DIAS ||--o{ PLANO_ITENS : "contém"
    EXERCICIOS ||--o{ PLANO_ITENS : "é usado em"
    PLANO_ITENS ||--o{ PLANO_ITEM_ALTERNATIVAS : "tem substitutos"
    PLANO_ITENS ||--o{ SUBSTITUICOES_EXERCICIO : "é substituído em"
    USUARIOS ||--o{ SERIES_EXECUTADAS : "marca (aluno)"
    USUARIOS ||--o{ COMENTARIOS_EXERCICIO : "escreve"
    USUARIOS ||--o{ RELATOS_DOR : "registra"
    USUARIOS ||--o{ OBSERVACOES_PRIVADAS : "é alvo de"
    USUARIOS ||--o{ AUDITORIA_ACESSOS : "é lido em"
    USUARIOS ||--o{ TERMOS_ACEITES : "aceita"
    USUARIOS ||--o{ MEDICOES : "registra (aluno)"
    USUARIOS ||--o{ SESSOES_TREINO : "inicia (aluno)"
    OUTBOX_EVENTOS ||--o| AVISOS_ENVIADOS : "gera"
```

**Agrupamento por contexto** (ver `architecture.md`, §1.3):

| Contexto | Tabelas |
|---|---|
| Identidade | `usuarios`, `tokens_acao`, `sessoes`, `refresh_tokens`, `auditoria_acessos`, `termos_aceites` |
| Vínculo | `personais`, `codigos_vinculo`, `vinculos`, `observacoes_privadas` |
| Anamnese | `questionarios`, `problemas_saude`, `questionario_problemas`, `equipamentos`, `questionario_equipamentos`, `consentimentos`, `reconhecimentos_alerta`, `medicoes` |
| Treinamento | `exercicios`, `planos_treino`, `planos_dias`, `plano_itens`, `plano_item_alternativas` |
| Execução | `sessoes_treino`, `series_executadas`, `comentarios_exercicio`, `substituicoes_exercicio`, `relatos_dor` |
| Infraestrutura | `outbox_eventos`, `avisos_enviados` |

---

## 2. Identidade

### 2.1 `usuarios`

Conta de acesso. **Uma conta tem um único papel.** Quem é personal e aluno ao mesmo tempo tem duas contas com e-mails diferentes (E-05.4).

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | Chave interna. |
| `uuid` | BINARY(16) | não | Identificador público. |
| `papel` | ENUM('PERSONAL','ALUNO') | não | **[REGRA]** define o painel e as permissões (use-cases §3). Imutável após criação. |
| `nome` | VARCHAR(100) | não | **[REGRA]** RN-02.4: entre 2 e 100 caracteres. Validado no domínio, não só no banco. |
| `email` | VARCHAR(254) | não | **[REGRA]** RN-02.1: único em toda a plataforma, independente do método de login. Gravado em minúsculas e sem espaços. `UNIQUE`. |
| `senha_hash` | VARCHAR(60) | **sim** | **[REGRA]** RN-02.3: somente hash bcrypt. **Nulo** para contas criadas só com Google (RN-14.3 permite definir senha depois). Nunca retornado pela API. |
| `google_sub` | VARCHAR(255) | sim | Identificador estável da conta Google. `UNIQUE`. Preenchido quando o usuário vincula o Google (RN-02.6: exige senha antes). |
| `email_confirmado_em` | DATETIME(3) | sim | **[REGRA]** RN-02.5 e RN-05.3: obrigatório para login por senha. Preenchido na criação quando o login é pelo Google (e-mail já verificado pelo provedor). Conta sem este campo e com `senha_hash` está **pendente** e só pode reenviar a confirmação (RN-02A.1). |
| `tentativas_falhas` | SMALLINT UNSIGNED | não | **[REGRA]** RN-03.1: zerado em login bem-sucedido. Default 0. |
| `bloqueado_ate` | DATETIME(3) | sim | **[REGRA]** RN-03.1: conta bloqueada enquanto `agora < bloqueado_ate`. Proposta: 15 minutos (V-DM-7). |
| `senha_alterada_em` | DATETIME(3) | sim | Usado para invalidar tokens emitidos antes da troca. |
| `avatar_url` | VARCHAR(500) | sim | Foto do usuário. Se nulo, o front gera o avatar de iniciais (HANDOFF §5.3). |
| `criado_em` | DATETIME(3) | não | |
| `atualizado_em` | DATETIME(3) | não | |
| `exclusao_solicitada_em` | DATETIME(3) | sim | **[REGRA]** UC-15 e RN-15.3: a conta fica inacessível a partir daqui. A purga ocorre 30 dias depois. |
| `ultima_exportacao_em` | DATETIME(3) | sim | **[REGRA]** limite de 1 exportação por 24 h (architecture §13). |

**Índices:** `UNIQUE(email)`, `UNIQUE(uuid)`, `UNIQUE(google_sub)`, `INDEX(papel, exclusao_solicitada_em)`.

### 2.2 `tokens_acao`

Tokens de uso único para confirmação de e-mail e recuperação de senha. Guardados como hash.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `usuario_id` | BIGINT UNSIGNED | não | FK → `usuarios.id`. |
| `tipo` | ENUM('CONFIRMAR_EMAIL','REDEFINIR_SENHA','CONFIRMAR_NOVO_EMAIL') | não | `CONFIRMAR_NOVO_EMAIL`: troca de e-mail (UC-17, RN-17.3). |
| `token_hash` | CHAR(64) | não | **[REGRA]** SHA-256 do token. O token em texto só existe no e-mail enviado. `UNIQUE`. |
| `email_novo` | VARCHAR(254) | sim | **[REGRA]** preenchido só para `CONFIRMAR_NOVO_EMAIL`. O e-mail só troca em `usuarios.email` quando o token é usado. |
| `expira_em` | DATETIME(3) | não | **[REGRA]** confirmação: 24 h (UC-02-A, passo 1). Recuperação: 30 min (RN-14.1). |
| `usado_em` | DATETIME(3) | sim | **[REGRA]** RN-02A.2 e RN-14.1: uso único. Ao usar, preenche o campo e não é aceito de novo. |
| `criado_em` | DATETIME(3) | não | **[REGRA]** limite de 5 reenvios por hora (E-02A.2) é contado sobre este campo. |

**Índices:** `UNIQUE(token_hash)`, `INDEX(usuario_id, tipo, criado_em)`.

### 2.3 `sessoes`

Uma sessão = um login em um dispositivo. Agrupa uma **família** de refresh tokens rotativos (architecture §5.3).

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | Referenciado no claim `sid` do JWT (via `uuid`). |
| `uuid` | BINARY(16) | não | Valor do claim `sid`. `UNIQUE`. |
| `usuario_id` | BIGINT UNSIGNED | não | FK. |
| `criada_em` | DATETIME(3) | não | |
| `ultimo_uso_em` | DATETIME(3) | não | **[REGRA]** RN-03.2: expira quando `agora - ultimo_uso_em > 7 dias`. Atualizado a cada renovação. |
| `expira_absoluta_em` | DATETIME(3) | não | **[PROPOSTA]** `criada_em + 30 dias`, independentemente de uso (V-DM-2). |
| `revogada_em` | DATETIME(3) | sim | **[REGRA]** UC-13 e RN-14.4: preenchido em logout, troca de senha, "encerrar em todos os dispositivos" ou detecção de reuso. |
| `motivo_revogacao` | ENUM('LOGOUT','TROCA_SENHA','TODOS_DISPOSITIVOS','REUSO_DETECTADO','EXPIRADA','CONTA_EXCLUIDA') | sim | **[AUDITORIA]** |
| `user_agent_resumo` | VARCHAR(120) | sim | Ex.: "Chrome · Android". Para a tela "dispositivos conectados", se houver. Não guardar o user agent completo. |
| `ip_hash` | CHAR(64) | sim | **[AUDITORIA]** hash do IP do login. Não guardar o IP em texto. |

**Índices:** `UNIQUE(uuid)`, `INDEX(usuario_id, revogada_em)`, `INDEX(ultimo_uso_em)` (limpeza).

### 2.4 `refresh_tokens`

Cada renovação cria uma linha. A anterior é marcada como usada. **Reuso de uma linha já usada revoga a sessão** (architecture §5.3).

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `sessao_id` | BIGINT UNSIGNED | não | FK → `sessoes.id`. |
| `token_hash` | CHAR(64) | não | SHA-256 do token opaco de 256 bits. `UNIQUE`. |
| `emitido_em` | DATETIME(3) | não | |
| `usado_em` | DATETIME(3) | sim | **[REGRA]** preenchido na rotação. Se um token com este campo preenchido for apresentado, a sessão inteira é revogada. |

**Índices:** `UNIQUE(token_hash)`, `INDEX(sessao_id)`.
**Retenção:** linhas com mais de 30 dias são apagadas por rotina de limpeza.

### 2.5 `auditoria_acessos`

Registra quando um **personal lê dados sensíveis de um aluno** (architecture §5.8). Não registra o conteúdo lido.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `personal_usuario_id` | BIGINT UNSIGNED | não | Quem leu. Mantido mesmo após exclusão da conta do personal, anonimizado (ver §8). |
| `aluno_usuario_id` | BIGINT UNSIGNED | não | De quem são os dados. |
| `recurso` | ENUM('QUESTIONARIO','EXECUCOES','RELATOS','OBSERVACOES','TREINO_ATUAL','HISTORICO') | não | **[SAÚDE]** o tipo do dado lido. |
| `criado_em` | DATETIME(3) | não | |
| `ip_hash` | CHAR(64) | sim | Hash, nunca texto. |

**Retenção:** 1 ano (V-DM-9). **Índices:** `INDEX(personal_usuario_id, criado_em)`, `INDEX(aluno_usuario_id, criado_em)`.

---

## 3. Vínculo

### 3.1 `personais`

Perfil do personal. Existe apenas para usuários com `papel = PERSONAL`. Relação 1:1 com `usuarios`.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `usuario_id` | BIGINT UNSIGNED | não | **PK e FK** → `usuarios.id`. |
| `codigo_vinculo_atual_id` | BIGINT UNSIGNED | não | FK → `codigos_vinculo.id`. Código vigente do personal. **[REGRA]** RN-04.1: um código por personal. |
| `criado_em` | DATETIME(3) | não | |

### 3.2 `codigos_vinculo`

Histórico de todos os códigos já gerados. Necessário para distinguir **código inexistente** (E-05.1) de **código revogado** (E-05.2).

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `personal_id` | BIGINT UNSIGNED | não | FK → `personais.usuario_id`. |
| `codigo` | CHAR(8) | não | **[REGRA]** RN-04.2: 8 caracteres alfanuméricos, não sequenciais. Alfabeto sem `0/O` e `1/I/L` (HANDOFF, tela 10). Gravado **sem o hífen** de exibição (`K7QM-29XD` → `K7QM29XD`). `UNIQUE` global, **nunca reutilizado**. |
| `criado_em` | DATETIME(3) | não | |
| `revogado_em` | DATETIME(3) | sim | **[REGRA]** RN-04.5: preenchido quando o personal gera um código novo. Código revogado não cria novos vínculos, mas os vínculos existentes permanecem. |

**Regra de validação do código** (RN-05.1, E-05.1, E-05.2):
- Não existe em `codigos_vinculo` → `VINCULO.CODIGO_INVALIDO`.
- Existe com `revogado_em` preenchido → `VINCULO.CODIGO_REVOGADO`.
- Existe e está ativo → válido. Não tem expiração (RN-04.4).

**Índices:** `UNIQUE(codigo)`, `INDEX(personal_id)`, `UNIQUE(personal_id, id)` (alvo da FK de `codigos_vinculo_ativos`).

**Código ativo:** o registro ativo fica em `codigos_vinculo_ativos` (§3.2.1), não em uma coluna deste modelo.

### 3.2.1 `codigos_vinculo_ativos` (tabela auxiliar)

Uma linha existe **só enquanto o código está ativo**. Gerar código novo (RN-04.5) apaga a linha do código anterior e cria a do novo, na mesma transação em que preenche `codigos_vinculo.revogado_em`.

| Coluna | Tipo | Nulo | Notas |
|---|---|---|---|
| `personal_id` | BIGINT UNSIGNED | não | **PK.** FK composta `(personal_id, codigo_id)` → `codigos_vinculo(personal_id, id)`, `ON DELETE CASCADE`. **[REGRA]** Garante **um código ativo por personal** (RN-04.1, RN-04.5). |
| `codigo_id` | BIGINT UNSIGNED | não | **UNIQUE.** Um código não fica ativo duas vezes. |

**Índices:** `PRIMARY(personal_id)`, `UNIQUE(codigo_id)`, `UNIQUE(personal_id, codigo_id)`.

### 3.3 `vinculos`

Relação entre um personal e um aluno. **Coração do modelo de permissões.**

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `uuid` | BINARY(16) | não | |
| `personal_id` | BIGINT UNSIGNED | não | FK → `personais.usuario_id`. |
| `aluno_id` | BIGINT UNSIGNED | não | FK → `usuarios.id` (papel ALUNO). |
| `codigo_id` | BIGINT UNSIGNED | não | FK → `codigos_vinculo.id`. Código usado para criar o vínculo. Rastreabilidade. |
| `iniciado_em` | DATETIME(3) | não | |
| `encerrado_em` | DATETIME(3) | sim | **[REGRA]** RN-08.1: após encerrado, o personal **perde acesso imediato** aos dados do aluno. Vínculo encerrado nunca é reaberto; um novo vínculo é criado. |
| `motivo_encerramento` | ENUM('DESVINCULADO_PELO_PERSONAL','TROCA_DE_PERSONAL','CONTA_EXCLUIDA') | sim | **[AUDITORIA]** preenchido quando `encerrado_em` existe. "Troca" é encerramento disparado pelo aluno (UC-06). |

**Regras de negócio no domínio:**
- Não criar vínculo se já existe vínculo ativo com o **mesmo** personal (E-06.3).
- Ao trocar de personal, encerrar o vínculo atual e criar o novo **na mesma transação** (UC-06).

**Índices:** `UNIQUE(uuid)`, `INDEX(personal_id, encerrado_em)` (lista de alunos ativos, RN-08.3), `INDEX(aluno_id, encerrado_em)`, `UNIQUE(aluno_id, id)` (alvo da FK de `vinculos_ativos`).

**Vínculo ativo:** o registro ativo fica em `vinculos_ativos` (§3.3.1). **Garante no máximo um vínculo ativo por aluno** (RN-05.2 e RN-06).

### 3.3.1 `vinculos_ativos` (tabela auxiliar)

Uma linha existe **só enquanto o vínculo está ativo**. Encerrar o vínculo (RN-08.1, UC-06) apaga a linha na mesma transação em que preenche `vinculos.encerrado_em`.

| Coluna | Tipo | Nulo | Notas |
|---|---|---|---|
| `aluno_id` | BIGINT UNSIGNED | não | **PK.** FK composta `(aluno_id, vinculo_id)` → `vinculos(aluno_id, id)`, `ON DELETE CASCADE`. **[REGRA]** Garante **no máximo um vínculo ativo por aluno** (RN-05.2). |
| `vinculo_id` | BIGINT UNSIGNED | não | **UNIQUE.** Um vínculo não fica ativo duas vezes. |

**Índices:** `PRIMARY(aluno_id)`, `UNIQUE(vinculo_id)`, `UNIQUE(aluno_id, vinculo_id)`.

### 3.4 `observacoes_privadas`

Observações do personal sobre o aluno. Só visíveis com consentimento de compartilhamento vigente (RN-08.2). Seguem o aluno para o próximo personal.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `aluno_id` | BIGINT UNSIGNED | não | FK → `usuarios.id`. **Chave de pertencimento é o aluno**, não o personal. |
| `autor_personal_id` | BIGINT UNSIGNED | não | FK → `personais.usuario_id`. Quem escreveu. Preservado mesmo após troca de personal. |
| `texto` | VARCHAR(2000) | não | **[SAÚDE]** texto livre. Não vai em log, e-mail ou exportação de outro usuário. |
| `criado_em` | DATETIME(3) | não | |
| `atualizado_em` | DATETIME(3) | não | |

**Regra de leitura:** o personal lê observações do aluno somente se (a) tem vínculo ativo **ou** é o personal anterior com histórico permitido, **e** (b) existe `consentimentos` vigente para o aluno. Sem consentimento vigente, a linha existe no banco mas não é retornada.

**Revogação do consentimento:** não apaga as observações; apenas oculta. Se o aluno consentir de novo, voltam a aparecer. **[PROPOSTA — V-DM-6]**

**Índices:** `INDEX(aluno_id, criado_em)`.

---

## 4. Anamnese (questionário e consentimentos)

### 4.1 `questionarios`

Questionário atual do aluno. **Uma única versão por aluno** (RN-07.4): as respostas são sobrescritas, mas a versão é incrementada para controlar reconhecimento de alerta.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `aluno_id` | BIGINT UNSIGNED | não | FK, `UNIQUE`. |
| `versao` | INT UNSIGNED | não | **[REGRA]** incrementada a cada alteração (RN-07.1). Usada por `reconhecimentos_alerta`. |
| `peso_kg` | DECIMAL(5,1) | não | **[SAÚDE]** **[REGRA]** obrigatório. Faixa 20,0 a 300,0 (E-07.2, tela 03). Uma casa decimal. |
| `altura_cm` | SMALLINT UNSIGNED | não | **[SAÚDE]** **[REGRA]** obrigatório. Faixa 100 a 250. CHECK no banco. |
| `data_nascimento` | DATE | não | **[REGRA]** obrigatório. A idade é **[DERIVADO]**, calculada na data da consulta. Tela 08 mostra "30 anos". |
| `objetivo` | ENUM('HIPERTROFIA','EMAGRECIMENTO','CONDICIONAMENTO','REABILITACAO','SAUDE_GERAL') | não | **[REGRA]** obrigatório. Chips da tela 03 (seleção única). |
| `dias_por_semana` | TINYINT UNSIGNED | não | **[REGRA]** obrigatório. 1 a 7 (E-07.2). Tela 03 mostra de 1 a 7. |
| `tempo_por_treino_min` | SMALLINT UNSIGNED | não | **[REGRA]** obrigatório. Valores 30, 45, 60 ou 90 (CHECK). |
| `nivel_experiencia` | ENUM('INICIANTE','INTERMEDIARIO','AVANCADO') | não | **[REGRA]** obrigatório. |
| `restricoes_texto` | VARCHAR(1000) | sim | **[SAÚDE]** **[REGRA]** opcional, até 1000 caracteres (UC-07). Se preenchido, mostra o aviso médico (RN-07.3) e gera alerta de saúde (RN-09.1). |
| `atualizado_em` | DATETIME(3) | não | **[REGRA]** exibido como "Atualizado pela aluna hoje, 09:12" (tela 08). Também define "Alterado hoje" na lista do personal (tela 07). |
| `criado_em` | DATETIME(3) | não | |

**Campos não persistidos:**
- **IMC:** [DERIVADO] = peso / (altura/100)². Exibido como apoio, não diagnóstico (RN-09.2).
- **Idade:** [DERIVADO] a partir de `data_nascimento`.
- **Alerta de saúde:** [DERIVADO] = `restricoes_texto` preenchido **ou** há ao menos um `problemas_saude` marcado (RN-09.1).

**Consentimento LGPD** (obrigatório para salvar) **não** fica nesta tabela. Fica em `consentimentos` (§4.5), porque é uma prova jurídica com data e versão do texto.

### 4.2 `problemas_saude` (catálogo)

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `codigo` | VARCHAR(40) | não | PK. Ex.: `HIPERTENSAO`, `DIABETES`, `CARDIOPATIA`. |
| `descricao` | VARCHAR(100) | não | Texto exibido em pt-BR. |
| `ativo` | BOOLEAN | não | Permite desativar uma opção sem migrar dados antigos. |

**Nota:** a especificação dá exemplos, não a lista final (UC-07). Catálogo em tabela permite ajustar sem migração de schema. **[V-DM-5]**

### 4.3 `questionario_problemas`

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `questionario_id` | BIGINT UNSIGNED | não | PK composta, FK. |
| `problema_codigo` | VARCHAR(40) | não | PK composta, FK → `problemas_saude`. |

**[SAÚDE]** Múltipla escolha (tela 03, "não desenhado" no HANDOFF, previsto em UC-07).

### 4.4 `equipamentos` e `questionario_equipamentos`

Mesma estrutura dos problemas de saúde, para **"Equipamentos disponíveis"** (UC-07; tela 08 mostra "Academia completa").

| Tabela | Atributos principais | Comentário |
|---|---|---|
| `equipamentos` | `codigo` PK, `descricao`, `ativo` | Ex.: `ACADEMIA_COMPLETA`, `HALTERES`, `SEM_EQUIPAMENTO`. |
| `questionario_equipamentos` | `questionario_id`, `equipamento_codigo` (PK composta) | **[REGRA]** se `SEM_EQUIPAMENTO` estiver marcado, não combinar com outros (validação de domínio). |

### 4.5 `consentimentos`

**Histórico de consentimentos**, com a versão do texto aceito. Cada concessão e revogação é uma linha ou atualização de linha, preservando a prova.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `aluno_id` | BIGINT UNSIGNED | não | FK → `usuarios.id`. |
| `tipo` | ENUM('DADOS_SAUDE_E_COMPARTILHAMENTO') | não | **[REGRA]** um único tipo (decisão do dono do produto). Uma checkbox obrigatória cobre o tratamento dos dados de saúde **e** o compartilhamento com o personal (RN-07.2, RN-08.2). Sem ela, o questionário não é salvo e o personal não monta treino. |
| `versao_texto` | VARCHAR(20) | não | **[REGRA]** versão do texto apresentado ao aluno (ex.: `2026-01`). Prova do que foi aceito. Texto final em validação (RN-07.2). |
| `concedido_em` | DATETIME(3) | não | **[REGRA]** momento do aceite, na tela do questionário (RN-07.2). |
| `revogado_em` | DATETIME(3) | sim | **[REGRA]** RN-08.2: o aluno pode revogar a qualquer momento, pelo "Meu perfil" ou pelo questionário. |
**Consentimento vigente:** o registro vigente fica em `consentimentos_vigentes` (§4.5.1). Garante **um consentimento vigente por aluno**. Revogados ficam como histórico.

### 4.5.1 `consentimentos_vigentes` (tabela auxiliar)

Uma linha existe **só enquanto o consentimento está vigente**. Revogar (RN-08.2) apaga a linha na mesma transação em que preenche `consentimentos.revogado_em`.

| Coluna | Tipo | Nulo | Notas |
|---|---|---|---|
| `aluno_id` | BIGINT UNSIGNED | não | **PK.** FK composta `(aluno_id, consentimento_id)` → `consentimentos(aluno_id, id)`, `ON DELETE CASCADE`. **[REGRA]** Garante **um consentimento vigente por aluno** (RN-07.2, RN-08.2). |
| `consentimento_id` | BIGINT UNSIGNED | não | **UNIQUE.** Um consentimento não fica vigente duas vezes. |

**Índices:** `PRIMARY(aluno_id)`, `UNIQUE(consentimento_id)`, `UNIQUE(aluno_id, consentimento_id)`.

**Regra de desbloqueio:** o questionário só é salvo se existir consentimento vigente, criado na mesma transação (E-07.4). Sem consentimento vigente, o personal não cria, edita nem publica treino para o aluno (E-10.5).

### 4.6 `termos_aceites`

Aceite dos termos de uso e da política de privacidade no cadastro (RN-02.7). Prova jurídica separada do consentimento de saúde.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `usuario_id` | BIGINT UNSIGNED | não | FK → `usuarios.id`. |
| `tipo` | ENUM('TERMOS_USO','POLITICA_PRIVACIDADE') | não | **[REGRA]** os dois são aceitos na mesma tela de cadastro. |
| `versao_texto` | VARCHAR(20) | não | **[REGRA]** versão publicada do documento aceito. |
| `aceito_em` | DATETIME(3) | não | **[REGRA]** RN-02.7. |

**Índice:** `UNIQUE(usuario_id, tipo, versao_texto)`. Retenção: apagado na purga da conta (§8).

### 4.7 `medicoes`

**Histórico de medidas corporais** (UC-21, tela "Progresso"). Uma linha por medida registrada. Não se sobrescreve: a série temporal é o produto.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `uuid` | BINARY(16) | não | Gerado pelo cliente, idempotente. `UNIQUE`. |
| `aluno_id` | BIGINT UNSIGNED | não | FK → `usuarios.id`. |
| `tipo` | ENUM('PESO','CINTURA','QUADRIL','BRACO','COXA') | não | **[SAÚDE]** **[REGRA]** lista **[PROPOSTA — V-DM-17]**. `PESO` é a mesma grandeza de `questionarios.peso_kg`. |
| `valor` | DECIMAL(5,1) | não | **[SAÚDE]** **[REGRA]** unidade fixa: kg para `PESO`, cm para os demais. CHECK por tipo (§11). |
| `data` | DATE | não | Dia da medição. Pode ser retroativa. `UNIQUE(aluno_id, tipo, data)`. |
| `origem` | ENUM('QUESTIONARIO','MANUAL') | não | **[REGRA]** RN-07.6: salvar o questionário com peso grava uma medição `PESO` com origem `QUESTIONARIO`. Se já houver `PESO` no mesmo dia, o valor e a origem são atualizados (ver RN-21.1). |
| `criado_em` | DATETIME(3) | não | |

**Índices:** `UNIQUE(uuid)`, `UNIQUE(aluno_id, tipo, data)`, `INDEX(aluno_id, tipo, data)` (gráfico de evolução).

### 4.8 `reconhecimentos_alerta`

Registra que o personal **leu e considerou** o alerta de saúde antes de publicar (RN-09.1, tela 08 "Li e considerei este alerta").

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `questionario_id` | BIGINT UNSIGNED | não | FK. |
| `questionario_versao` | INT UNSIGNED | não | **[REGRA]** a versão reconhecida. Se o aluno alterar o questionário, a versão muda e o alerta precisa ser reconhecido de novo. |
| `personal_id` | BIGINT UNSIGNED | não | FK → `personais.usuario_id`. |
| `reconhecido_em` | DATETIME(3) | não | |

**Índice único:** `UNIQUE(questionario_id, questionario_versao, personal_id)`.

---

## 5. Treinamento

### 5.1 `exercicios` (biblioteca)

Catálogo de exercícios. Pode ser **pré-pronto** (global) ou **criado por um personal**.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `uuid` | BINARY(16) | não | |
| `criado_por_personal_id` | BIGINT UNSIGNED | sim | **[REGRA]** nulo = exercício pré-pronto da plataforma (tela 09: biblioteca com miniaturas). Preenchido = criado pelo personal (o personal "adiciona o nome do exercício, … uma imagem", conforme sua resposta). |
| `nome` | VARCHAR(100) | não | **[REGRA]** obrigatório. Ex.: "Agachamento livre", "Leg press 45°". |
| `grupo` | ENUM('PERNAS','COSTAS','PEITO','CORE','OMBROS','BRACOS') | não | **[REGRA]** filtros da biblioteca (tela 09: Pernas, Costas, Peito, Core). Lista fechada (V-DM-16). |
| `equipamento` | VARCHAR(40) | sim | Ex.: "barra", "máquina", "halteres". Mostrado na linha da biblioteca ("Pernas · barra"). |
| `imagem_url` | VARCHAR(500) | sim | **[REGRA]** pré-prontos: caminho estático no front. Criados pelo personal: URL do Cloudinary. Nulo = o front mostra o ícone de halteres (HANDOFF §5.2). |
| `imagem_publica_id` | VARCHAR(200) | sim | Identificador do Cloudinary, para remoção. |
| `criado_em` | DATETIME(3) | não | |
| `excluido_em` | DATETIME(3) | sim | **[REGRA]** exclusão lógica. Exercício excluído some da biblioteca, mas treinos antigos continuam referenciando-o. |

**Índices:** `UNIQUE(uuid)`, `INDEX(criado_por_personal_id, excluido_em)`, `INDEX(grupo, excluido_em)`.

**Regra de dono:** personal só edita ou exclui exercícios que ele criou. Exercício pré-pronto é somente leitura para personais (administração da biblioteca fora do escopo; V-DM-11).

### 5.2 `planos_treino`

**Plano de treino semanal** (a "Treino" do caso de uso). Uma linha por plano publicado, por rascunho, por modelo ou por versão alternativa. Publicar **não apaga** o plano anterior, porque o histórico e o retorno ao treino padrão anterior dependem dele (RN-10.9, RN-11.1, RN-06.2).

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `uuid` | BINARY(16) | não | Usado em `ETag` e na API. |
| `tipo` | ENUM('PADRAO','ALTERNATIVO','MODELO') | não | **[REGRA]** `PADRAO`: treino normal. `ALTERNATIVO`: lesão/dor/restrição (RN-10.8, tela 09 "Criar versão alternativa"). `MODELO`: "Salvar como modelo" (tela 09 e menu "Modelos de treino"). |
| `status` | ENUM('RASCUNHO','PUBLICADO','CANCELADO') | não | **[REGRA]** RN-10.6: somente `PUBLICADO` é visível ao aluno. Modelos ficam sempre em `RASCUNHO` (não são atribuídos). `CANCELADO` = rascunho descartado. |
| `personal_id` | BIGINT UNSIGNED | não | FK → `personais.usuario_id`. **Autor.** Preservado após troca de personal (RN-06.2). |
| `aluno_id` | BIGINT UNSIGNED | sim | FK → `usuarios.id`. **Nulo** para `MODELO`. Obrigatório para os demais. |
| `plano_principal_id` | BIGINT UNSIGNED | sim | FK → `planos_treino.id`. Para `ALTERNATIVO`: o plano padrão que ele substitui durante a lesão. |
| `motivo_alternativo` | ENUM('LESAO','DOR','RESTRICAO','PROBLEMA_SAUDE') | sim | **[SAÚDE]** **[REGRA]** obrigatório quando `tipo = ALTERNATIVO` ("com motivo opcional", UC-10 passo 2). Validação de domínio. |
| `nome` | VARCHAR(100) | sim | Obrigatório para `MODELO`. Ex.: "Hipertrofia 4x". |
| `valido_de` | DATE | sim | **[REGRA]** RN-10.12: início da vigência = **data da publicação**, não o início da semana. Se o personal publica na quarta, o treino aparece para o aluno a partir da quarta (decisão do dono do produto). Obrigatório para `PADRAO` e `ALTERNATIVO` publicados. |
| `valido_ate` | DATE | sim | **[REGRA]** fim do período. **Nulo = "até alterar"** (UC-10 passo 4). Calculado como `valido_de + 7·N − 1 dia`, onde N é o número de semanas escolhido (tela 09: "4 semanas"). |
| `base_plano_id` | BIGINT UNSIGNED | sim | FK → `planos_treino.id`. **[REGRA]** último `PADRAO` publicado antes deste. Para onde o aluno volta quando o prazo termina (RN-10.9). Ver V-DM-3. |
| `numero_versao` | INT UNSIGNED | não | Sequencial por aluno e tipo. Para histórico e auditoria. |
| `row_version` | INT UNSIGNED | não | **[TÉCNICO]** incrementado a cada alteração. Vira o `ETag` e valida o `If-Match` (E-12.2). |
| `publicado_em` | DATETIME(3) | sim | **[REGRA]** RN-10.3: o aluno vê a versão publicada **imediatamente**. |
| `criado_em` | DATETIME(3) | não | |
| `atualizado_em` | DATETIME(3) | não | |

**Regras de domínio (não cabem em CHECK simples):**
- Publicar exige ao menos 1 dia com ao menos 1 exercício (RN-10.1, E-10.1).
- Publicar exige que o alerta de saúde do aluno esteja reconhecido na versão atual (RN-09.1).
- Não sobrepor períodos de dois `PADRAO` publicados do mesmo aluno.
- Um aluno tem no máximo um rascunho `PADRAO` aberto por vez (tela 09 mostra um status por vez).

**Índices:**
- `UNIQUE(uuid)`.
- `INDEX(aluno_id, status, tipo, valido_de)`: treino vigente (consulta mais frequente do aluno).
- `INDEX(personal_id, aluno_id)`: lista de treinos do personal.
- `INDEX(personal_id, tipo, status)`: modelos do personal.

### 5.3 `planos_dias`

Um treino por dia da semana dentro de um plano (tela 09: abas "Seg · Treino A", "Ter · Treino B"...).

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `plano_id` | BIGINT UNSIGNED | não | FK → `planos_treino.id`, `ON DELETE CASCADE`. |
| `dia_semana` | TINYINT UNSIGNED | não | **[REGRA]** 0 = domingo … 6 = sábado. **A semana começa no domingo** (RN-10.5). CHECK 0 a 6. |
| `rotulo` | VARCHAR(60) | sim | Ex.: "Treino B · Inferiores & core" (tela 04). Opcional. |
| `duracao_min` | SMALLINT UNSIGNED | sim | **[REGRA]** RN-10.11: duração estimada do treino do dia, **informada pelo personal** em minutos. **Obrigatória para publicar** (validação de domínio). Faixa proposta **5 a 240** (V-DM-18). CHECK quando preenchido. Tela 04 mostra "Duração · 50 min". |
| `criado_em` | DATETIME(3) | não | |

**Única:** `UNIQUE(plano_id, dia_semana)`. **Um treino por dia** por plano.
**Regra:** um plano sem nenhum dia, ou com dia vazio, ou sem `duracao_min`, não é publicado (E-10.1, RN-10.11).

### 5.3.1 Como o treino aparece para o aluno

Consulta de "treino de hoje": o plano `PUBLICADO` cujo intervalo `[valido_de, valido_ate]` cobre a data atual (no fuso de São Paulo, RN-10.12). Se nenhum cobrir, usa `base_plano_id` (RN-10.9). `valido_de` é a data da publicação, então um treino publicado na quarta aparece na quarta, mesmo que a semana tenha começado no domingo (RN-11.5).

### 5.4 `plano_itens`

Exercício dentro de um dia de treino. **Séries, repetições, carga e descanso ficam aqui**, não no catálogo, porque mudam de um treino para outro.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `uuid` | BINARY(16) | não | |
| `dia_id` | BIGINT UNSIGNED | não | FK → `planos_dias.id`, `ON DELETE CASCADE`. |
| `exercicio_id` | BIGINT UNSIGNED | não | FK → `exercicios.id`. **Chave de continuidade**: RN-10.4 preserva marcações quando o exercício continua existindo na nova versão. |
| `ordem` | TINYINT UNSIGNED | não | **[REGRA]** RN-10.7: ordem definida pelo personal (alça de arrastar, tela 09). `UNIQUE(dia_id, ordem)`. |
| `series` | TINYINT UNSIGNED | não | **[REGRA]** RN-10.2: inteiro positivo. CHECK ≥ 1. Tela 09 "SÉRIES". |
| `repeticoes` | SMALLINT UNSIGNED | sim | **[REGRA]** RN-10.2: inteiro positivo. Usado quando o exercício é por repetição. |
| `tempo_segundos` | SMALLINT UNSIGNED | sim | Usado quando o exercício é por tempo (ex.: prancha, "40s"). **CHECK:** exatamente um entre `repeticoes` e `tempo_segundos` está preenchido. |
| `carga_kg` | DECIMAL(6,2) | sim | **[REGRA]** RN-10.2 e RN-11.3: **opcional**; quando informada, positiva e decimal. Nulo = exibido como "sem carga definida". Tela 09 mostra "—" quando vazio. |
| `descanso_segundos` | SMALLINT UNSIGNED | sim | Duração do descanso após cada série. Usado pelo cronômetro (tela 05, "a duração vem do descanso definido pelo personal"). |
| `substituivel` | BOOLEAN | não | **[REGRA]** RN-10.10: a substituição só existe se o personal habilitou **neste exercício**. Default falso. Tela 09 "Substituível". |
| `observacao` | VARCHAR(500) | sim | Ex.: "10 / perna" ou "lento na descida". UC-10 passo 3. |

**Observação importante:** tela 09 mostra "10 / perna" em repetições. Como `repeticoes` é número, a informação "por perna" vai em `observacao`. Decisão a confirmar (V-DM-8).

### 5.5 `plano_item_alternativas`

Exercícios que o aluno pode usar **no lugar** de um item substituível (tela 09: "Alternativas: Agachamento no smith · Cadeira extensora").

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `plano_item_id` | BIGINT UNSIGNED | não | PK composta, FK. |
| `exercicio_id` | BIGINT UNSIGNED | não | PK composta, FK → `exercicios.id`. |
| `ordem` | TINYINT UNSIGNED | não | Ordem de exibição. |

**Regra:** só existe linha aqui se o `plano_itens.substituivel = true` (validação de domínio, não de banco).

---

### 5.6 Exercícios pré-prontos (seed)

Os exercícios básicos vêm do próprio sistema, carregados na migração inicial a partir de [exercicios-pre-prontos.json](exercicios-pre-prontos.json). Não há tela de administração (V-DM-11, resolvido).

- **41 exercícios** nos grupos PERNAS (11), PEITO (7), COSTAS (6), OMBROS (5), BRACOS (7) e CORE (5).
- Gravados com `criado_por_personal_id = NULL`, então são somente leitura para os personais.
- Alternativas de substituição (`plano_item_alternativas`) já vêm no seed para os exercícios citados no design: agachamento livre → agachamento no smith e cadeira extensora; afundo com halteres → afundo no smith.
- Só três exercícios têm imagem, os das telas do design. Os demais aparecem com o ícone de halteres até receberem imagem.
- A lista é uma seleção dos exercícios mais praticados. Foi montada a partir de fontes de divulgação e das telas do design, e deve ser revisada por um profissional de educação física antes do lançamento.

**Fontes consultadas:** [Smart Fit — exercícios para iniciantes](https://www.smartfit.com.br/news/?p=46339), [My-Best — exercícios mais praticados](https://br.my-best.com/21586), [Buscapé — exercícios para ganhar massa muscular](https://www.buscape.com.br/musculacao-ginastica/conteudo/exercicios-para-ganhar-massa-muscular), [LA Fitness — os 10 exercícios mais populares](https://blog.lafitness.com/2019/01/23/the-top-10-most-popular-exercises-and-how-to-perform-them-properly/).

---

## 6. Execução

### 6.1 `series_executadas`

Marcações feitas pelo aluno durante o treino. **Tabela de maior volume** (estimativa: cerca de 500 mil linhas por ano para 100 alunos ativos; ver §9).

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `uuid` | BINARY(16) | não | **[REGRA]** gerado **pelo cliente**. Torna o `PUT` idempotente e seguro para a fila offline (E-12.1, architecture §9.3). `UNIQUE`. |
| `aluno_id` | BIGINT UNSIGNED | não | FK → `usuarios.id`. |
| `data` | DATE | não | **[REGRA]** dia local em que a série foi marcada. Só aceita o **dia atual** (RN-12.4, E-12.4). |
| `exercicio_id` | BIGINT UNSIGNED | não | FK → `exercicios.id`. Exercício **realizado** (pode ser o substituto, RN-12.7). |
| `numero_serie` | TINYINT UNSIGNED | não | Série dentro do exercício (tela 05: coluna "SÉRIE"). |
| `concluida_em` | DATETIME(3) | sim | **[REGRA]** RN-12.2: nulo = desmarcada (permitido no mesmo dia). Tela 05: check verde. |
| `carga_realizada_kg` | DECIMAL(6,2) | sim | **[REGRA]** RN-12.5: carga efetivamente usada, registrada pelo aluno (tela 05 coluna "KG"). Alimenta o gráfico do personal (tela 08). |
| `repeticoes_realizadas` | SMALLINT UNSIGNED | sim | Tela 05 coluna "REPS". |
| `criado_em` | DATETIME(3) | não | |
| `atualizado_em` | DATETIME(3) | não | |

**Únicas:** `UNIQUE(uuid)`, `UNIQUE(aluno_id, data, exercicio_id, numero_serie)`. Uma série por posição no dia.

**Regras:**
- Marcação pertence ao **aluno**, não ao personal (RN-12.1).
- Se o exercício foi substituído (RN-12.7), a substituição fica em `substituicoes_exercicio`, e a série registra o exercício substituto.
- Ao publicar nova versão do treino (RN-10.4), as marcações dos exercícios que continuam existindo são mantidas (busca por `exercicio_id`). As demais ficam no histórico, sem apagar.
- Pode ser criada uma linha por série por dia. A tela 05 mostra 4 séries por exercício, por exemplo.

**Índices:**
- `UNIQUE(uuid)`, `UNIQUE(aluno_id, data, exercicio_id, numero_serie)`.
- `INDEX(aluno_id, exercicio_id, data)`: coluna "ANTERIOR" da tela 05 (última execução do mesmo exercício) e gráfico de carga.
- `INDEX(aluno_id, data)`: treino do dia e aderência semanal.

### 6.2 `comentarios_exercicio`

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `uuid` | BINARY(16) | não | |
| `aluno_id` | BIGINT UNSIGNED | não | FK. |
| `data` | DATE | não | Dia do treino a que o comentário se refere. |
| `exercicio_id` | BIGINT UNSIGNED | não | FK. |
| `texto` | VARCHAR(500) | não | **[REGRA]** comentário do aluno (tela 05 "Comentar este exercício para o personal…"). RN-12.6: visível ao personal. |
| `criado_em` | DATETIME(3) | não | |
| `resposta_personal` | VARCHAR(500) | sim | **[REGRA]** RN-12.6: "o personal responde no próprio treino" (seção 6 do caso de uso). O caso de uso não detalha esta resposta (V-DM-12). |
| `respondido_por_personal_id` | BIGINT UNSIGNED | sim | FK → `personais.usuario_id`. |
| `respondido_em` | DATETIME(3) | sim | |

**Índice:** `INDEX(aluno_id, data)`.

### 6.3 `substituicoes_exercicio`

Histórico de substituições, registrado como **"substituído"** (RN-10.8, RN-12.7).

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `aluno_id` | BIGINT UNSIGNED | não | FK. |
| `data` | DATE | não | |
| `plano_item_id` | BIGINT UNSIGNED | não | FK → `plano_itens.id`. Item do treino que foi substituído. |
| `exercicio_original_id` | BIGINT UNSIGNED | não | FK → `exercicios.id`. Preservado mesmo que o item mude depois (RN-10.8: "o original permanece registrado"). |
| `exercicio_substituto_id` | BIGINT UNSIGNED | não | FK → `exercicios.id`. **[REGRA]** deve constar em `plano_item_alternativas` do item (RN-10.10). |
| `criado_em` | DATETIME(3) | não | |

**Índice:** `INDEX(aluno_id, data)`.

### 6.4 `relatos_dor`

Relato de dor ou lesão feito pelo aluno durante o treino (UC-16).

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `uuid` | BINARY(16) | não | **[REGRA]** gerado pelo cliente, idempotente (E-16.1: reenvio automático). |
| `aluno_id` | BIGINT UNSIGNED | não | FK. Dono do relato. Fica no histórico do aluno (RN-16.3). |
| `personal_id` | BIGINT UNSIGNED | não | FK → `personais.usuario_id`. **[REGRA]** personal vinculado **no momento do relato** (RN-16.1). Apenas este personal recebe o alerta. Personais posteriores acessam pelo histórico (RN-16.3). |
| `data` | DATE | não | Dia do treino. |
| `exercicio_id` | BIGINT UNSIGNED | sim | **[REGRA]** tela 06 "Onde aconteceu?": exercício pré-selecionado ou nulo = "Treino todo". |
| `intensidade` | TINYINT UNSIGNED | não | **[SAÚDE]** **[REGRA]** escala 0 a 10 (tela 06). CHECK 0 a 10. |
| `descricao` | VARCHAR(500) | sim | **[SAÚDE]** texto opcional (tela 06). **Nunca** vai no e-mail nem em log (architecture §5.7). |
| `criado_em` | DATETIME(3) | não | |
| `status` | ENUM('ABERTO','ATENDIDO') | não | **[REGRA]** tela 07 "alerta de dor aberto". Ver V-DM-13. |
| `atendido_em` | DATETIME(3) | sim | |
| `plano_atendimento_id` | BIGINT UNSIGNED | sim | FK → `planos_treino.id`. Treino novo que atendeu o relato, se for esse o critério (V5 da arquitetura). |

**Regras:**
- O alerta chega ao personal **por e-mail**, com o aviso de que há um relato e um link para o painel. O texto do relato **não** vai no e-mail (dado de saúde).
- O alerta também aparece na faixa de alerta do painel (tela 07), até ser atendido.
- O relato **não altera o treino** (RN-16.2). Quem altera é o personal.
- Gera alerta mesmo que o treino não seja concluído (RN-16.4). Por isso não depende de `series_executadas`.
- O aluno **não é avisado** de que o relato foi recebido (RN-16.2, decisão do dono do produto).
- Se o vínculo for encerrado antes do envio, o relato fica só no histórico do aluno (E-16.2). Não é enviado ao personal anterior.

**Índices:**
- `UNIQUE(uuid)`.
- `INDEX(personal_id, status, criado_em)`: painel de alertas (tela 07).
- `INDEX(aluno_id, data)`: histórico.

### 6.5 `sessoes_treino`

**Sessão de treino do aluno** em um dia: início e fim do treino (UC-12, RN-12.8). Uma por aluno por dia.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `aluno_id` | BIGINT UNSIGNED | não | FK → `usuarios.id`. |
| `data` | DATE | não | Dia local da sessão (RN-12.4). |
| `iniciado_em` | DATETIME(3) | não | **[REGRA]** RN-12.8: momento em que o aluno tocou em "Iniciar treino". |
| `concluido_em` | DATETIME(3) | sim | **[REGRA]** RN-12.9: preenchido quando todas as séries do dia estão marcadas. Nulo = em andamento. |
| `duracao_real_min` | SMALLINT UNSIGNED | sim | **[DERIVADO]** `concluido_em − iniciado_em`, gravado no fechamento para facilitar a comparação com o estimado (RN-12.10). |

**Único:** `UNIQUE(aluno_id, data)`.
**Regra:** RN-12.10: o personal vê a duração estimada (`planos_dias.duracao_min`) ao lado da real.

### 6.6 Aderência (sem tabela)

Não há tabela de resumo de aderência no MVP. A aderência é calculada sob demanda, a partir de `sessoes_treino` (dias concluídos e planejados) e `series_executadas` (séries concluídas e planejadas), conforme RN-20.1 e §9.3.

---

## 7. Infraestrutura

### 7.1 `outbox_eventos`

Padrão outbox (architecture §8). Gravado na mesma transação do caso de uso.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | Ordem de criação. |
| `uuid` | BINARY(16) | não | |
| `tipo` | VARCHAR(80) | não | Ex.: `RelatoDorRegistrado`, `TreinoPublicado`. |
| `agregado_tipo` | VARCHAR(60) | não | Ex.: `RelatoDor`. |
| `agregado_id` | BIGINT UNSIGNED | não | |
| `payload` | JSON | não | **[REGRA]** somente IDs e dados mínimos. **Nunca** texto de relato, observação ou questionário (LGPD). |
| `criado_em` | DATETIME(3) | não | |
| `processado_em` | DATETIME(3) | sim | Nulo = pendente. |
| `tentativas` | SMALLINT UNSIGNED | não | Default 0. Backoff e alerta após N tentativas. |
| `ultimo_erro` | VARCHAR(500) | sim | Sem dados pessoais. |

**Índice:** `INDEX(processado_em, criado_em)`. Leitura: `WHERE processado_em IS NULL ORDER BY id LIMIT 50 FOR UPDATE SKIP LOCKED`.
**Retenção:** eventos processados há mais de 30 dias são apagados.

### 7.2 `avisos_enviados`

Deduplicação de e-mails: impede que o mesmo aviso seja enviado duas vezes, mesmo se o evento for reprocessado.

| Atributo | Tipo | Nulo | Comentário |
|---|---|:---:|---|
| `id` | BIGINT UNSIGNED | não | |
| `chave` | VARCHAR(120) | não | `UNIQUE`. Ex.: `prazo-vencido:treino:{uuid}`. |
| `enviado_em` | DATETIME(3) | não | |

**Uso:** o aviso de "treino devolvido ao anterior" (RN-10.9) é enviado uma vez por plano expirado.

---

## 8. Exclusão e anonimização (LGPD)

Processo de purga, 30 dias após `usuarios.exclusao_solicitada_em` (RN-15.3):

| Tabela | Ação na purga | Motivo |
|---|---|---|
| `usuarios` | Anonimiza: `nome = 'Usuário removido'`, `email = 'removido-{id}@invalido'`, `senha_hash = NULL`, `google_sub = NULL`, `avatar_url = NULL` | Mantém integridade referencial de `vinculos`, `planos_treino` (autor) e `auditoria_acessos`. |
| `sessoes`, `refresh_tokens`, `tokens_acao` | Apagar | Sem utilidade após a exclusão. |
| `questionarios`, `questionario_problemas`, `questionario_equipamentos`, `reconhecimentos_alerta`, `medicoes` | Apagar | **[SAÚDE]** |
| `consentimentos`, `termos_aceites` | Apagar | Prova de consentimento só é exigível enquanto houver tratamento. **[V-DM-14]** |
| `series_executadas`, `comentarios_exercicio`, `relatos_dor`, `substituicoes_exercicio`, `sessoes_treino` | Apagar | RN-15.1 e UC-15: histórico apagado junto. |
| `observacoes_privadas` | Apagar | RN-15.1 (decidido): apagadas junto com a conta (V-DM-15). |
| `vinculos` | Já encerrados pelo passo 2 de UC-15 | Mantém o registro com `motivo_encerramento = CONTA_EXCLUIDA`. |
| `planos_treino` do aluno | Apagar | Pertencem ao aluno. |
| `planos_treino` do personal (modelos) | Mantém | Modelos pertencem ao personal. |
| `auditoria_acessos` | Mantém, anonimizado | Obrigação de rastreabilidade (1 ano). |
| `personais` (ao excluir personal) | RN-15.2: vínculos encerrados antes. Código revogado. Modelos mantidos com autor anonimizado. | — |

---

## 9. Índices e desempenho

### 9.1 Volume estimado (plano: ~20 personais, ~100 alunos)

| Tabela | Linhas por ano (estimativa) | Motivo |
|---|---|---|
| `series_executadas` | ~500 mil | 100 alunos × 4 treinos/semana × 52 semanas × 6 exercícios × 4 séries × ~0,8 de aderência |
| `planos_treino` / `plano_itens` | ~50 mil / ~300 mil | Publicações e itens por publicação |
| `refresh_tokens` | ~50 mil | 1 renovação a cada 10 min com aba aberta, limpeza mensal |
| `outbox_eventos` | ~20 mil | |
| `auditoria_acessos` | ~100 mil | |

Com esse volume, MySQL atende sem particionamento. Revisar se ultrapassar 10 milhões de linhas.

### 9.2 Consultas críticas e índices

| Consulta (tela) | Tabela e índice | Observação |
|---|---|---|
| Lista de alunos do personal (tela 07) | `vinculos(personal_id, encerrado_em)` + agregações | Uma consulta com `JOIN` em questionário, treino vigente e aderência. Sem N+1. |
| Treino vigente do aluno (tela 04) | `planos_treino(aluno_id, status, tipo, valido_de)` | Retorna o plano publicado que cobre a data de hoje; se nenhum, o `base_plano_id` (RN-11.1). |
| Marcações do dia (tela 05) | `series_executadas(aluno_id, data)` | Pequeno por dia. |
| Coluna "ANTERIOR" (tela 05) | `series_executadas(aluno_id, exercicio_id, data)` | Última data anterior ao dia atual. |
| Gráfico de carga (tela 08) | `series_executadas(aluno_id, exercicio_id, data)` | Agregação por semana, `MAX(carga_realizada_kg)`. |
| Aderência semanal (tela 07, 08) | `sessoes_treino(aluno_id, data)` e `series_executadas(aluno_id, data)` | Calculada sob demanda (§6.6, §9.3). |
| Evolução de medidas (tela Progresso) | `medicoes(aluno_id, tipo, data)` | Série temporal por tipo. |
| Duração estimada × real (tela 08) | `planos_dias.duracao_min`, `sessoes_treino.duracao_real_min` | Leitura direta. |
| Alertas abertos (tela 07) | `relatos_dor(personal_id, status, criado_em)` | Pequeno. |
| Validação de código (tela 02) | `codigos_vinculo(codigo)` | Único. |
| Processador de outbox | `outbox_eventos(processado_em, criado_em)` | `SKIP LOCKED`. |

### 9.3 Cuidados

- Aderência e gráficos são **calculados sob demanda** no MVP. Se ficarem lentos, criar tabela de resumo semanal atualizada pelo processador de outbox.
- `DECIMAL` em vez de `FLOAT` para peso e carga.
- Textos longos (`descricao`, `texto`) ficam em `VARCHAR` com limite pequeno. Não usar `TEXT` sem necessidade, para não pesar nas linhas.
- Não há `SELECT *` na aplicação. Consultas de leitura usam colunas explícitas.

---

## 10. Mapeamento das telas → dados

Cada campo de tela tem uma origem no modelo. Esta seção serve para conferir que nada ficou de fora.

### 10.1 Aluno (mobile)

| Tela | Campo / dado exibido | Tabela.coluna |
|---|---|---|
| 02 Cadastro | Nome completo | `usuarios.nome` |
| 02 | E-mail | `usuarios.email` |
| 02 | Senha (ajuda: mínimo 8, letras e números) | `usuarios.senha_hash` (regra no domínio) |
| 02 | Código do personal `K7QM-29XD` | `codigos_vinculo.codigo` (sem hífen) → `vinculos` |
| 02 | Continuar com Google | `usuarios.google_sub`, `email_confirmado_em` |
| 03 Questionário | Peso (kg) | `questionarios.peso_kg` |
| 03 | Altura (cm) | `questionarios.altura_cm` |
| 03 | Data de nascimento | `questionarios.data_nascimento` (idade derivada) |
| 03 | Foco / objetivo (chips) | `questionarios.objetivo` |
| 03 | Dias disponíveis por semana (1–7) | `questionarios.dias_por_semana` |
| 03 | Tempo por treino (30/45/60/90) | `questionarios.tempo_por_treino_min` |
| 03 | Nível de experiência | `questionarios.nivel_experiencia` |
| 03 | Lesões ou restrições (até 1000) | `questionarios.restricoes_texto` |
| 03 | Aviso médico (derivado) | regra: `restricoes_texto` ou `problemas_saude` marcados |
| 03 | Problemas de saúde (múltipla escolha) | `questionario_problemas` (catálogo `problemas_saude`) |
| 03 | Equipamentos disponíveis | `questionario_equipamentos` (catálogo `equipamentos`) |
| 03 | Checkbox única de consentimento (dados de saúde + compartilhamento com o personal); botão "Salvar" desabilitado sem ela | `consentimentos` (tipo `DADOS_SAUDE_E_COMPARTILHAMENTO`) |
| 03 | Peso gravado também no histórico | `medicoes` (tipo `PESO`, origem `QUESTIONARIO`, RN-07.6) |
| 02 Cadastro | Checkbox de termos de uso e política de privacidade | `termos_aceites` |
| 04 Treino de hoje | Faixa da semana (dom–sáb), pontos de treino | `planos_dias` (dia_semana) + `planos_treino` vigente |
| 04 | Card do treino: nome, nº de exercícios, duração, recorrência | `planos_dias.rotulo`, contagem de `plano_itens`, `planos_dias.duracao_min`, `planos_treino.valido_ate` |
| 04 | Nome do personal | `usuarios.nome` via `vinculos` |
| 04 | Exercício: nome, miniatura, séries × reps, carga, descanso | `exercicios`, `plano_itens` |
| 04 | "Substituível" e "Alternativo · motivo" | `plano_itens.substituivel`, `planos_treino.tipo`, `motivo_alternativo` |
| 04 | "sem carga definida" | `plano_itens.carga_kg` nulo |
| 05 Em andamento | Botão "Iniciar treino", cronômetro da sessão | `sessoes_treino.iniciado_em`, `concluido_em` |
| 05 | Cronômetro de descanso | `plano_itens.descanso_segundos` |
| 05 | Tabela de séries: anterior, KG, REPS, check | `series_executadas` (atual) e última linha anterior do mesmo exercício |
| 05 | Comentário do exercício | `comentarios_exercicio.texto` |
| 05 | Substituir (só se substituível) | `plano_itens.substituivel`, `plano_item_alternativas`, `substituicoes_exercicio` |
| 06 Relatar dor | Onde aconteceu (exercício ou treino todo) | `relatos_dor.exercicio_id` (nulo = treino todo) |
| 06 | Intensidade 0–10 | `relatos_dor.intensidade` |
| 06 | Descrição opcional | `relatos_dor.descricao` |

### 10.2 Personal (desktop)

| Tela | Campo / dado exibido | Tabela.coluna ou derivação |
|---|---|---|
| 07 Alunos | Indicadores: alunos ativos | Contagem de `vinculos` ativos |
| 07 | Questionários pendentes | Vínculo ativo sem `questionarios` |
| 07 | Alertas de dor abertos | `relatos_dor` com `status = ABERTO` |
| 07 | Aderência média da semana | Derivada de `series_executadas` |
| 07 | Faixa de alerta: aluno, nível, exercício, tempo, texto | `relatos_dor` + `usuarios.nome` + `exercicios.nome` (texto só no painel, nunca no e-mail) |
| 07 | Tabela: aluno, objetivo/frequência, questionário (Respondido / Pendente / Alterado hoje), treino (Publicado / Pendente / Rascunho), aderência, última atividade | `questionarios`, `planos_treino.status`, derivados |
| 07 | "Dor relatada 6/10" | `relatos_dor.intensidade` |
| 08 Detalhe | Cabeçalho: idade, objetivo, nível, "vinculada desde mar/2026" | `questionarios`, `vinculos.iniciado_em` |
| 08 | Alerta de saúde + checkbox "Li e considerei" | `reconhecimentos_alerta` |
| 08 | Questionário: peso, altura, IMC (derivado), objetivo, disponibilidade, equipamentos, última atualização | `questionarios`, `questionario_equipamentos` |
| 08 | Gráfico de carga realizada por semana | `series_executadas.carga_realizada_kg` agregado |
| 08 | Aderência da semana "3 de 4 treinos" | Calculada de `sessoes_treino` e `series_executadas` |
| 08 | Duração estimada × real da sessão | `planos_dias.duracao_min`, `sessoes_treino.duracao_real_min` (RN-12.10) |
| 08 | Responder comentário do aluno (UC-22) | `comentarios_exercicio.resposta_personal`, `respondido_em` |
| 08 | Observações privadas (visíveis só para o personal) | `observacoes_privadas` (com consentimento vigente) |
| 08 | Desvincular | `vinculos.encerrado_em`, `motivo_encerramento` |
| 09 Montar treino | Status Rascunho / Publicado | `planos_treino.status` |
| 09 | Dias da semana (Dom–Sáb) | `planos_dias.dia_semana` |
| 09 | Duração do treino do dia (min), obrigatória para publicar | `planos_dias.duracao_min` (RN-10.11) |
| 09 | Motivo do treino alternativo (4 opções: lesão, dor, restrição, problema de saúde) | `planos_treino.motivo_alternativo` |
| 09 | Manter este treino por "4 semanas" / "até alterar" | `planos_treino.valido_de`, `valido_ate` |
| 09 | "Válido de 27/12 a 23/01" | `valido_de`, `valido_ate` |
| 09 | Aviso "volta ao treino padrão anterior" | `base_plano_id` |
| 09 | Editor: ordem (alça), exercício, séries, reps/tempo, carga (kg), descanso, substituível | `plano_itens.*` |
| 09 | Alternativas do exercício substituível | `plano_item_alternativas` |
| 09 | Biblioteca: busca, filtros por grupo, miniaturas, "+" (sem vídeo nesta versão) | `exercicios.nome`, `grupo`, `imagem_url`, `equipamento` |
| 09 | Modelos de treino (UC-19) | `planos_treino.tipo = MODELO` |
| 09 | Duplicar semana anterior | Cópia de `planos_dias` e `plano_itens` |
| 09 | Salvar como modelo | `planos_treino.tipo = MODELO` |
| 09 | Criar versão alternativa (lesão / dor) | `planos_treino.tipo = ALTERNATIVO`, `plano_principal_id`, `motivo_alternativo` |
| 10 Código de vínculo | Código em 8 blocos, Copiar, Ocultar | `codigos_vinculo.codigo` (ativo) |
| 10 | Gerar novo código (modal) | Revoga o ativo e cria novo em `codigos_vinculo` |
| 10 | "Os alunos atuais continuam vinculados" | `vinculos` **não** é alterado (RN-04.5) |

### 10.2.1 Aba "Progresso" do aluno (UC-21) e relatórios (UC-20)

| Tela | Campo / dado exibido | Tabela.coluna ou derivação |
|---|---|---|
| Progresso | Medidas por tipo, com histórico | `medicoes` |
| Progresso | Registrar medida (tipo, valor, data) | `medicoes` (origem `MANUAL`) |
| Relatórios (personal) | Aderência por semana | Calculada de `sessoes_treino` e `series_executadas` |
| Relatórios | Carga por exercício | `series_executadas` agregado |

### 10.2.2 "Meu perfil" (UC-17), ambos os papéis

| Tela | Campo / dado exibido | Tabela.coluna |
|---|---|---|
| Meu perfil | Alterar senha (exige senha atual) | `usuarios.senha_hash`, `senha_alterada_em`; revoga `sessoes` (RN-14.4) |
| Meu perfil | Alterar e-mail (confirma no novo endereço) | `tokens_acao` tipo `CONFIRMAR_NOVO_EMAIL`, `email_novo` |
| Meu perfil | Exportar dados | Gera arquivo a partir das tabelas do titular; limite em `usuarios.ultima_exportacao_em` |
| Meu perfil | Sair | `sessoes.revogada_em`, motivo `LOGOUT` |
| Meu perfil | Excluir conta | `usuarios.exclusao_solicitada_em` (§8) |
| Meu perfil (aluno) | Revogar consentimento | `consentimentos.revogado_em` |
| Meu perfil (aluno) | Trocar personal (código novo obrigatório) | `codigos_vinculo` + `vinculos` (UC-06) |

### 10.3 Lacunas encontradas no design

Ao cruzar as telas com os casos de uso, encontrei estes pontos. Os dois primeiros afetam o modelo diretamente.

| # | Lacuna | Impacto | Sugestão |
|---|---|---|---|
| L1 | ~~A tela 03 mostra só uma checkbox~~ | **Resolvido:** uma única checkbox cobre dados de saúde e compartilhamento (decisão do dono do produto). Tipo único em `consentimentos`. O mock da tela 03 ainda precisa ser ajustado no Figma (HANDOFF). |
| L2 | ~~Tela 03 não tem problemas de saúde nem equipamentos~~ | **Resolvido:** campos incluídos na tela 03 (HANDOFF §tela 03). Desenho no Figma pendente. |
| L3 | ~~Tela 09 mostra "vídeo"~~ | **Resolvido:** vídeo fora desta versão. `exercicios.video_url` removido. |
| L4 | **Tela 09 mostra "10 / perna"** como repetições. | Não cabe em `repeticoes` inteiro. | Ver V-DM-8. |
| L5 | **Tela 05 mostra "Anterior"** (última execução do mesmo exercício). | Não é um campo, é consulta. Modelado como índice. | Nenhuma ação. |
| L6 | **Tela 07 mostra "Alterado hoje"** como status de questionário. | Derivado de `questionarios.atualizado_em`. | Nenhuma ação. |
| L7 | **Não há tela nem caso de uso de administração** da biblioteca de exercícios pré-prontos. | Modelado como registros com `criado_por_personal_id` nulo, carregados por migração. | Ver V-DM-11. |
| L8 | ~~Relatórios e histórico de evolução sem caso de uso~~ | **Resolvido:** UC-20 (relatórios de aderência) e UC-21 (progresso e medições). Tabela `medicoes`; aderência calculada sob demanda. |
| L9 | **Tela 05 não tem botão de iniciar treino nem cronômetro da sessão.** | Sem `sessoes_treino` não há duração real. | Resolvido: `sessoes_treino` e ajuste da tela 05 (HANDOFF). |
| L10 | **Tela 09 não tem campo de duração do treino.** | Sem `duracao_min`, a tela 04 não mostra duração. | Resolvido: campo obrigatório para publicar (RN-10.11). |

---

## 11. Restrições (CHECK) e lógica de integridade

Restrições que o MySQL aplica diretamente:

```sql
-- questionarios
ALTER TABLE questionarios
  ADD CONSTRAINT ck_peso CHECK (peso_kg BETWEEN 20.0 AND 300.0),
  ADD CONSTRAINT ck_altura CHECK (altura_cm BETWEEN 100 AND 250),
  ADD CONSTRAINT ck_dias CHECK (dias_por_semana BETWEEN 1 AND 7),
  ADD CONSTRAINT ck_tempo CHECK (tempo_por_treino_min IN (30, 45, 60, 90));

-- planos_dias
ALTER TABLE planos_dias
  ADD CONSTRAINT ck_dia_semana CHECK (dia_semana BETWEEN 0 AND 6),
  ADD CONSTRAINT ck_duracao CHECK (duracao_min IS NULL OR duracao_min BETWEEN 5 AND 240);

-- medicoes (unidade por tipo)
ALTER TABLE medicoes
  ADD CONSTRAINT ck_medicao_valor CHECK (
    (tipo = 'PESO' AND valor BETWEEN 20.0 AND 300.0) OR
    (tipo <> 'PESO' AND valor BETWEEN 20.0 AND 250.0)
  );

-- plano_itens
ALTER TABLE plano_itens
  ADD CONSTRAINT ck_series CHECK (series >= 1),
  ADD CONSTRAINT ck_carga CHECK (carga_kg IS NULL OR carga_kg > 0),
  ADD CONSTRAINT ck_um_de_reps_ou_tempo CHECK (
    (repeticoes IS NULL) <> (tempo_segundos IS NULL)
  );

-- relatos_dor
ALTER TABLE relatos_dor
  ADD CONSTRAINT ck_intensidade CHECK (intensidade BETWEEN 0 AND 10);

-- series_executadas
ALTER TABLE series_executadas
  ADD CONSTRAINT ck_numero_serie CHECK (numero_serie >= 1);
```

**Unicidade de ativos/vigentes:** tabelas auxiliares com chave primária ou `UNIQUE` (`codigos_vinculo_ativos` §3.2.1, `vinculos_ativos` §3.3.1, `consentimentos_vigentes` §4.5.1). Não há colunas geradas: o MySQL 8 não permite FK com `CASCADE` sobre coluna base de coluna gerada (ERROR 1215), e o Prisma não modela essas colunas. Migração: `20261223000000_ativos_em_tabelas_auxiliares`.

```sql
-- uma sessão por aluno por dia já está em UNIQUE(aluno_id, data) de sessoes_treino
```

Regras que **não** cabem no banco, aplicadas no domínio e testadas:
- Período de `PADRAO` publicado sem sobreposição para o mesmo aluno.
- Um treino publicado precisa de ao menos um dia com exercício.
- Substituto deve constar nas alternativas do item substituível.
- `SEM_EQUIPAMENTO` não combina com outros equipamentos.
- Personal só altera exercício que criou.

---

## 12. Validação: pontos que dependem de você

| # | Item | Proposta deste documento | Motivo |
|---|---|---|---|
| **V-DM-1** | Checkboxes de consentimento | **Resolvido:** uma checkbox obrigatória, tipo único `DADOS_SAUDE_E_COMPARTILHAMENTO` | Decisão do dono do produto. Redação final do texto ainda em validação. |
| **V-DM-2** | Vida absoluta da sessão | 30 dias (`expira_absoluta_em`) | Não estava na especificação. |
| **V-DM-3** | Volta ao treino anterior ao vencer o prazo | Vigente volta ao `base_plano_id` (o último padrão publicado **antes** deste). | RN-10.9 diz "volta ao último treino publicado", **Resolvido** (decisão do dono do produto): volta ao treino padrão publicado imediatamente anterior ao que venceu, conforme use-cases RN-10.9. |
| **V-DM-4** | Fuso horário do "dia atual" | `America/Sao_Paulo`, virada às 00h, calculado na aplicação | **Resolvido:** fuso de Brasília (decisão do dono do produto). |
| **V-DM-5** | Lista de problemas de saúde e equipamentos | Catálogo editável, com valores a definir | UC-07 dá exemplos, não a lista final. |
| **V-DM-6** | Revogar consentimento de compartilhamento | Oculta as observações, não apaga | Decisão de produto. |
| **V-DM-7** | Duração do bloqueio por tentativas | 15 minutos | RN-03.1 diz "temporariamente". |
| **V-DM-8** | "10 / perna" | Repetições numéricas + texto em `observacao` | A tela 09 mistura número e texto. |
| **V-DM-9** | Retenção de auditoria | 1 ano | Recomendação técnica. |
| **V-DM-10** | Vídeo na biblioteca | **Resolvido:** sem vídeo nesta versão. Campo removido. | Decisão do dono do produto. |
| **V-DM-11** | Quem cadastra exercícios pré-prontos | **Resolvido:** seed da migração a partir de `exercicios-pre-prontos.json` (§5.6). Não há papel de administrador. | — |
| **V-DM-12** | Resposta do personal ao comentário do aluno | **Resolvido** por UC-22: campos `resposta_personal` e `respondido_em` | Fluxo descrito no caso de uso. |
| **V-DM-13** | O que torna um alerta "atendido" | Publicação de treino novo para o aluno, ou marcação manual | Ver V5 da arquitetura. |
| **V-DM-14** | Consentimentos após exclusão de conta | Apagar, com a conta | Prova de consentimento só é exigível enquanto houver tratamento. |
| **V-DM-15** | Observações privadas na exclusão | Apagar | **Resolvido:** RN-15.1 decidido. |
| **V-DM-16** | Grupos musculares | **Resolvido:** PERNAS, COSTAS, PEITO, OMBROS, BRACOS, CORE | Lista fechada, usada no enum de `exercicios.grupo`. |
| **V-DM-17** | Lista de medidas corporais | `PESO`, `CINTURA`, `QUADRIL`, `BRACO`, `COXA`, em `medicoes` | **Proposta.** Faixa de 20 a 250 cm, conforme RN-21.4 (use-cases), a validar. |
| **V-DM-18** | Duração do treino (RN-10.11) | Inteiro em minutos, faixa 5 a 240, obrigatório para publicar | **Proposta.** Fórmula: o personal informa, sem cálculo automático. |
| **V-DM-19** | Sessão de treino | Uma `sessoes_treino` por aluno por dia; fim quando todas as séries do dia estão marcadas | Proposta de regra de RN-12.9. |
| **V-DM-20** | Troca de e-mail (RN-17.3, RN-17.5) | Confirmação no novo endereço; token `CONFIRMAR_NOVO_EMAIL` | **A validar:** prazo do token e se o e-mail antigo também recebe aviso. |
| **V-DM-21** | Efeitos da revogação do consentimento (RN-08.2) | Oculta observações e bloqueia criar, editar e publicar treino (E-10.5) | **A validar.** Treino já publicado continua visível ao aluno. |
