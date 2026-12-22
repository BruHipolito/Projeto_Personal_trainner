# Casos de Uso — Plataforma de Conexão Aluno ↔ Personal Trainer

> Documento de **validação**. Itens marcados com **[A VALIDAR]** ainda são decisões em aberto. Itens marcados com **[DECIDIDO]** foram respondidos pelo dono do produto e já estão refletidos nas regras.

---

## 1. Visão geral

Sistema web que conecta **alunos de academia** a **personal trainers autônomos**. A plataforma **não é vinculada a uma academia específica**: o objetivo é facilitar a comunicação direta entre o profissional autônomo e os seus alunos.

O personal cria a conta (com confirmação de e-mail), possui **um único código de vínculo** para todos os seus alunos, administra seus alunos, analisa os questionários respondidos por eles e monta o treino semanal. O aluno se cadastra com o código do personal, responde ao questionário, visualiza o treino e marca os exercícios conforme executa.

---

## 2. Atores

| Ator | Descrição | Autenticado? |
|---|---|---|
| **Visitante** | Pessoa que acessa a tela inicial sem conta. | Não |
| **Personal Trainer** | Profissional autônomo que cria treinos e gerencia alunos. | Sim |
| **Aluno** | Praticante de academia; pode ter um personal por vez. | Sim |
| **Sistema** | Processos automáticos (envio de e-mail, validação de código, expiração de sessão, notificações). | N/A |
| **Provedor Google** | Serviço externo de autenticação (OAuth), usado por personal e aluno. | N/A |

---

## 3. Matriz de permissões

Legenda: ✅ permitido · ❌ negado · 🔗 permitido somente se houver vínculo ativo entre o personal e o aluno

| Ação | Visitante | Aluno | Personal | Sistema |
|---|:---:|:---:|:---:|:---:|
| Ver tela de boas-vindas e escolher perfil | ✅ | ✅ | ✅ | — |
| Criar conta de personal (e-mail/senha ou Google) | ✅ | ❌ | ❌ | — |
| Confirmar e-mail da conta | ✅ | ✅ | ✅ | — |
| Entrar como personal (e-mail/senha ou Google) | ✅ | ❌ | ✅ | — |
| Visualizar código de vínculo (aba própria) | ❌ | ❌ | ✅ | — |
| Solicitar novo código de vínculo | ❌ | ❌ | ✅ | — |
| Criar conta de aluno (e-mail/senha ou Google) + código | ✅ | ❌ | ❌ | — |
| Entrar como aluno (e-mail/senha ou Google) | ✅ | ✅ | ❌ | — |
| Informar código de vínculo (primeiro acesso ou troca de personal) | ❌ | ✅ | ❌ | — |
| Listar seus alunos | ❌ | ❌ | ✅ | — |
| Ver dados cadastrais e questionário de um aluno | ❌ | 🔗 próprio | ✅ | — |
| Manter observações privadas sobre o aluno (após consentimento) | ❌ | ❌ | 🔗 | — |
| Desvincular aluno | ❌ | ❌ | ✅ | — |
| Responder e alterar questionário | ❌ | ✅ próprio | ❌ | — |
| Criar / editar / excluir treino semanal | ❌ | ❌ | 🔗 | — |
| Criar treino alternativo (lesão/restrição) | ❌ | ❌ | 🔗 | — |
| Habilitar opção de substituição de exercício | ❌ | ❌ | 🔗 | — |
| Substituir exercício (somente se habilitado pelo personal) | ❌ | 🔗 próprio | ❌ | — |
| Definir ordem dos exercícios no dia | ❌ | ❌ | 🔗 | — |
| Alterar ordem dos exercícios | ❌ | ❌ | 🔗 | — |
| Visualizar treino semanal publicado | ❌ | 🔗 próprio | 🔗 | — |
| Marcar exercício como concluído (somente do dia atual) | ❌ | ✅ próprio | ❌ | — |
| Registrar carga realizada | ❌ | ✅ próprio | 🔗 (leitura) | — |
| Comentar exercício | ❌ | ✅ próprio | 🔗 | — |
| Relatar dor ou lesão durante o treino | ❌ | ✅ próprio | 🔗 (recebe alerta) | — |
| Visualizar progresso e histórico de treinos | ❌ | ✅ próprio | 🔗 | — |
| Gerir "Meu perfil" (senha, e-mail, exportar dados, sair, excluir conta) | ❌ | ✅ próprio | ✅ próprio | — |
| Trocar de personal (com código do novo personal) | ❌ | ✅ próprio | ❌ | — |
| Cadastrar exercício próprio | ❌ | ❌ | ✅ | — |
| Gerir modelos de treino | ❌ | ❌ | ✅ | — |
| Ver relatórios de aderência | ❌ | ❌ | 🔗 | — |
| Registrar medições e ver progresso | ❌ | ✅ próprio | 🔗 (leitura, com consentimento) | — |
| Responder comentário do aluno | ❌ | ❌ | 🔗 | — |
| Enviar e-mails transacionais e notificações | ❌ | ❌ | ❌ | ✅ |
| Invalidar sessões expiradas | ❌ | ❌ | ❌ | ✅ |

**Regra geral:** nenhum ator acessa dados de outro usuário sem vínculo ativo. Dados de aluno só são visíveis ao personal vinculado e ao próprio aluno. O histórico pertence à conta do aluno (ver RN-06.2).

---

## 4. Casos de uso

### UC-01 — Acessar tela inicial e escolher perfil

- **Ator principal:** Visitante
- **Pré-condição:** nenhuma.
- **Descrição:** a tela inicial apresenta uma introdução curta ao sistema e dois caminhos: "Sou aluno" e "Sou personal trainer". A mensagem de boas-vindas aparece nesta tela.
- **Fluxo principal:**
  1. Visitante acessa a URL do sistema.
  2. Sistema exibe a introdução e os dois botões de perfil.
  3. Visitante seleciona um perfil.
  4. Sistema direciona para a tela do perfil escolhido.
- **Regras de negócio:**
  - RN-01.1: a escolha de perfil não cria conta nem registra dados; é apenas navegação.
  - RN-01.2: usuário já logado é redirecionado ao painel do seu perfil, sem passar por esta tela.
- **Fluxos de erro:**
  - E-01.1: falha ao carregar a página → exibir mensagem genérica e botão "Tentar novamente".

---

### UC-02 — Cadastrar personal trainer

- **Ator principal:** Personal Trainer
- **Pré-condição:** Visitante na tela do perfil personal.
- **Descrição:** o personal cria conta com nome, e-mail e senha, ou com conta Google.
- **Fluxo principal (e-mail e senha):**
  1. Personal escolhe "Criar conta".
  2. Informa nome, e-mail e senha (com confirmação) e marca o aceite dos Termos de Uso e da Política de Privacidade.
  3. Sistema valida os campos.
  4. Sistema cria a conta e envia e-mail de confirmação.
  5. Personal confirma o e-mail pelo link recebido (UC-02-A, abaixo).
  6. Sistema autentica o personal e o direciona ao painel. Como ainda não há alunos, o painel mostra a mensagem para compartilhar o código de vínculo (UC-04).
- **Fluxo alternativo (Google):**
  1. Personal escolhe "Continuar com Google".
  2. Sistema redireciona ao provedor Google e aguarda autorização.
  3. Sistema recebe nome e e-mail; cria a conta se não existir.
  4. Sistema autentica o personal e o direciona ao painel.
- **Regras de negócio:**
  - RN-02.1: e-mail é único em toda a plataforma, independentemente do método de login.
  - RN-02.2: **[DECIDIDO]** senha com no mínimo 8 caracteres, com letras e números.
  - RN-02.3: senha é armazenada apenas em forma de hash.
  - RN-02.4: nome obrigatório, entre 2 e 100 caracteres.
  - RN-02.5: **[DECIDIDO]** confirmação de e-mail é **obrigatória** para contas criadas por e-mail e senha. Sem confirmação, a conta não acessa o painel.
  - RN-02.6: **[DECIDIDO]** conta criada por e-mail e senha cujo e-mail depois entra com Google: pedir login com senha primeiro
  - RN-02.7: **[DECIDIDO]** o aceite dos Termos de Uso e da Política de Privacidade é obrigatório para criar conta, de personal ou de aluno. O sistema guarda a versão aceita e a data.
- **Fluxos de erro:**
  - E-02.1: e-mail já cadastrado → "Já existe uma conta com este e-mail. Deseja entrar?"
  - E-02.2: e-mail em formato inválido → erro no campo, sem submeter.
  - E-02.3: senha e confirmação diferentes → erro no campo de confirmação.
  - E-02.4: senha fora da política → lista dos requisitos não atendidos.
  - E-02.5: Google cancelado ou negado pelo usuário → retorna à tela de cadastro sem erro técnico.
  - E-02.6: Google não retorna e-mail verificado → recusar cadastro com mensagem explicativa.
  - E-02.7: falha no envio do e-mail de confirmação → conta fica pendente; usuário pode solicitar reenvio.

#### UC-02-A — Confirmar e-mail

- **Ator principal:** Personal Trainer, Aluno
- **Pré-condição:** conta criada por e-mail e senha, ainda não confirmada.
- **Fluxo principal:**
  1. Sistema envia link de confirmação com validade limitada de 24 horas **[DECIDIDO]**.
  2. Usuário clica no link.
  3. Sistema marca o e-mail como confirmado e libera o acesso.
- **Regras de negócio:**
  - RN-02A.1: login de conta não confirmada é permitido apenas para reenviar o e-mail de confirmação.
  - RN-02A.2: link de confirmação é de uso único.
- **Fluxos de erro:**
  - E-02A.1: link expirado ou já usado → oferecer reenvio.
  - E-02A.2: pedido de reenvio além do limite **[DECIDIDO: 5 reenvios por hora]** → mensagem de espera.

---

### UC-03 — Entrar como personal trainer

- **Ator principal:** Personal Trainer
- **Pré-condição:** conta existente e e-mail confirmado.
- **Fluxo principal (e-mail e senha):**
  1. Personal informa e-mail e senha.
  2. Sistema valida credenciais e confirmação de e-mail.
  3. Sistema cria sessão.
  4. Sistema exibe o painel do personal (lista de alunos e aba de código de vínculo — ver UC-04).
- **Fluxo alternativo (Google):** igual ao UC-02, sem criação de conta.
- **Regras de negócio:**
  - RN-03.1: após 10 tentativas inválidas seguidas, bloquear temporariamente o login **[DECIDIDO]**.
  - RN-03.2: **[DECIDIDO]** sessão expira após 1 semana sem uso.
  - RN-03.3: mensagens de erro não revelam se o e-mail existe ou não.
- **Fluxos de erro:**
  - E-03.1: credenciais inválidas → "E-mail ou senha incorretos."
  - E-03.2: conta bloqueada por tentativas → mensagem com tempo restante.
  - E-03.3: sessão expirada durante uso → redirecionar ao login, preservando a tela de destino quando possível.
  - E-03.4: conta criada por Google tentando login por senha → orientar uso do botão Google ou "Definir senha".
  - E-03.5: e-mail não confirmado → oferecer reenvio (UC-02-A).

---

### UC-04 — Obter, revelar e solicitar novo código de vínculo

- **Ator principal:** Personal Trainer
- **Pré-condição:** personal autenticado.
- **Descrição:** o personal possui **um único código de vínculo**, usado por todos os seus alunos. O código fica em uma aba própria do painel, onde pode ser revelado e copiado.
- **Fluxo principal:**
  1. Personal abre a aba "Código de vínculo".
  2. Sistema mostra o código oculto por padrão **[DECIDIDO: aba própria; revelar sob demanda]**.
  3. Personal revela, copia e envia o código ao aluno por fora do sistema.
- **Fluxo alternativo — solicitar novo código:**
  1. Personal escolhe "Gerar novo código" (ex.: caso o código tenha vazado ou dado problema).
  2. Sistema pede confirmação, explicando que o código antigo deixa de funcionar para novos vínculos.
  3. Sistema invalida o código anterior e gera um novo.
- **Regras de negócio:**
  - RN-04.1: **[DECIDIDO]** o personal tem apenas **um código**, válido para todos os seus alunos.
  - RN-04.2: código deve ser único, não sequencial e difícil de adivinhar (mínimo sugerido: 8 caracteres alfanuméricos).
  - RN-04.3: **[DECIDIDO]** o código só é exigido **no primeiro acesso** do aluno (cadastro ou troca de personal), ver UC-05 e UC-06.
  - RN-04.4: **[DECIDIDO]** o código não tem expiração, pois o personal controla pela regeneração.
  - RN-04.5: regenerar o código não desvincula alunos já vinculados; afeta apenas novos vínculos. **[DECIDIDO]**.
  - RN-04.6: código de vínculo **não** dá acesso a dados; apenas inicia o vínculo.
- **Fluxos de erro:**
  - E-04.1: falha ao gerar novo código → manter o código anterior ativo e informar a falha.

---

### UC-05 — Cadastrar aluno com código de vínculo

- **Ator principal:** Aluno
- **Pré-condição:** Aluno possui o código do personal.
- **Descrição:** o aluno cria conta, já ficando vinculado ao personal no primeiro acesso. A conta pode ser criada com e-mail e senha ou com conta Google.
- **Fluxo principal (e-mail e senha):**
  1. Aluno lê a mensagem "Seja bem-vindo" e escolhe "Sou aluno".
  2. Aluno escolhe "Criar conta", informa nome, e-mail, senha e código do personal, e marca o aceite dos Termos de Uso e da Política de Privacidade (RN-02.7).
  3. Sistema valida o código.
  4. Sistema cria a conta e o vínculo ativo com o personal.
  5. Sistema envia e-mail de confirmação (UC-02-A).
  6. Após confirmar, sistema direciona o aluno ao questionário (UC-07).
- **Fluxo alternativo (Google):**
  1. Aluno escolhe "Continuar com Google".
  2. Sistema autentica com Google e cria a conta se não existir.
  3. **[DECIDIDO]** Sistema exige o código do personal mesmo com login Google.
  4. Sistema cria o vínculo e direciona ao questionário (UC-07).
- **Regras de negócio:**
  - RN-05.1: código inexistente ou revogado não cria conta nem vínculo.
  - RN-05.2: **[DECIDIDO]** aluno tem **no máximo um personal por vez**.
  - RN-05.3: **[DECIDIDO]** confirmação de e-mail obrigatória (mesma regra do UC-02). Não se aplica ao login por Google, cujo e-mail já vem verificado pelo provedor.
  - RN-05.4: aluno que já tem conta não cria outra; usa UC-06.
  - RN-05.5: **[DECIDIDO]** a regra RN-02.6 (pedir login com senha antes de entrar com Google, quando o e-mail já existe) também vale para o aluno.
- **Fluxos de erro:**
  - E-05.1: código inexistente → "Código inválido. Confirme com seu personal."
  - E-05.2: código revogado (após novo código gerado) → "Este código não está mais ativo. Solicite o novo código ao seu personal."
  - E-05.3: e-mail já cadastrado como aluno → "Já existe conta com este e-mail. Entre e use o código."
  - E-05.4: e-mail já cadastrado como personal → recusar com mensagem genérica, sem revelar o perfil. **[DECIDIDO]** uma mesma pessoa pode ter conta de personal e conta de aluno, com e-mails diferentes
  - E-05.5: aluno já vinculado a outro personal → aplicar RN-05.2 (ver UC-06, troca de personal).
  - E-05.6: senha fora da política → mesmo tratamento de E-02.4.
  - E-05.7: Google sem código informado → bloquear acesso ao painel até o código ser informado.

---

### UC-06 — Entrar como aluno e trocar de personal

- **Ator principal:** Aluno
- **Pré-condição:** conta de aluno existente e confirmada.
- **Fluxo principal (login):**
  1. Aluno entra com e-mail e senha **ou** com Google.
  2. Sistema valida credenciais e cria sessão.
  3. **[DECIDIDO]** Se o aluno já tiver vínculo ativo, exibe o painel do aluno, **sem pedir código novamente**.
  4. Se não houver vínculo ativo, exibe a tela para informar o código do personal.
- **Fluxo alternativo — trocar de personal (pela aba "Meu perfil", UC-17):**
  1. Aluno, que já tem personal, abre "Meu perfil" e escolhe "Trocar personal".
  2. Sistema encerra o vínculo atual (ver UC-08 do lado do personal anterior).
  3. Aluno informa o código de vínculo do novo personal (RN-06.4).
  4. Sistema cria o novo vínculo e disponibiliza ao novo personal todo o histórico do aluno (RN-06.2).
- **Regras de negócio:**
  - RN-06.1: **[DECIDIDO]** aluno pode fazer login com Google.
  - RN-06.2: **[DECIDIDO]** o histórico de treinos continua na conta (e-mail) do aluno. O novo personal tem **acesso total ao histórico** do aluno: lista de treinos, execuções, relatos de dor, medições e questionário. As **observações privadas** também seguem para ele, desde que o consentimento de compartilhamento esteja vigente (RN-08.2). O aluno **não pode escolher** não compartilhar: o compartilhamento é obrigatório. **[DECIDIDO]** o novo personal também vê a execução do personal anterior (marcações, cargas e comentários)
  - RN-06.3: troca de personal não apaga treinos nem questionários.
  - RN-06.4: **[DECIDIDO]** a troca de personal exige o código de vínculo do **novo** personal, mesmo que o aluno já tenha usado outro código antes.
- **Fluxos de erro:**
  - E-06.1: credenciais inválidas → "E-mail ou senha incorretos."
  - E-06.2: código inválido ou revogado → mesmas mensagens de E-05.1 e E-05.2.
  - E-06.3: aluno já vinculado ao mesmo personal → "Você já está vinculado a este personal."

---

### UC-07 — Responder e atualizar questionário

- **Ator principal:** Aluno
- **Pré-condição:** aluno autenticado e vinculado a um personal.
- **Descrição:** o aluno informa dados para o personal montar o treino. Pode alterar as respostas quando achar necessário.
- **Campos sugeridos** **[DECIDIDO]**:

| Campo | Tipo | Obrigatório | Regra |
|---|---|:---:|---|
| Peso | número (kg) | Sim | 20 a 300, uma casa decimal |
| Altura | número (cm) | Sim | 100 a 250 |
| Foco / objetivo | seleção | Sim | Ex.: hipertrofia, emagrecimento, condicionamento, reabilitação, saúde geral |
| Dias disponíveis por semana | número | Sim | 1 a 7 |
| Tempo disponível por treino | seleção | Sim | Ex.: 30, 45, 60, 90 min |
| Nível de experiência | seleção | Sim | Iniciante, intermediário, avançado |
| Lesões ou restrições | texto | Não | Máximo 1000 caracteres |
| Problemas de saúde | seleção múltipla | Não | Ex.: hipertensão, diabetes, cardiopatia |
| Equipamentos disponíveis | seleção múltipla | Não | Ex.: academia completa, halteres, sem equipamento |
| Data de nascimento | data | Sim | Sistema calcula idade |

- **Fluxo principal:**
  1. Aluno acessa o questionário.
  2. Aluno preenche ou altera os campos e marca a caixa de consentimento (RN-07.2).
  3. Sistema valida e salva, registrando data da última atualização e uma medição de peso no histórico (RN-07.6).
  4. Sistema notifica o personal que o questionário foi respondido ou alterado.
- **Regras de negócio:**
  - RN-07.1: **[DECIDIDO]** o aluno pode alterar o questionário sempre que quiser.
  - RN-07.2: **[DECIDIDO]** os dados de saúde e corporais são **dados pessoais sensíveis** (LGPD, art. 11). Há **uma única caixa de consentimento**, obrigatória para salvar, que cobre o tratamento dos dados e o compartilhamento com o personal. Texto proposto: "Autorizo o uso dos meus dados de saúde e corporais e o compartilhamento com meu personal para a montagem do meu treino (LGPD, art. 11)." Sem marcá-la, o aluno não avança (E-07.4). **[A VALIDAR: redação final]**
  - RN-07.3: campos de saúde devem ter aviso de que o aluno deve consultar médico antes de iniciar exercícios, quando houver restrição.
  - RN-07.4: **[DECIDIDO]** manter apenas a versão atual do questionário. O histórico de peso e medidas fica em medições (RN-07.6 e UC-21).
  - RN-07.5: alteração do questionário gera notificação ao personal (ver seção 6).
  - RN-07.6: **[DECIDIDO]** cada salvamento do questionário com peso grava uma medição de peso no histórico (UC-21).
- **Fluxos de erro:**
  - E-07.1: campo obrigatório vazio → erro no campo, não salva.
  - E-07.2: valor fora da faixa → mensagem com a faixa aceita.
  - E-07.3: falha ao salvar → manter as respostas preenchidas no formulário e permitir reenvio.
  - E-07.4: caixa de consentimento não marcada → botão "Salvar respostas" desabilitado; o aluno não avança.

---

### UC-08 — Administrar alunos (personal)

- **Ator principal:** Personal Trainer
- **Pré-condição:** personal autenticado.
- **Fluxo principal:**
  1. Personal abre a lista de alunos.
  2. Sistema exibe nome, situação do questionário (respondido / pendente), situação do treino (publicado / pendente) e aderência da semana.
  3. Personal seleciona um aluno e vê detalhes: questionário, treino atual, histórico de conclusão, relatos de dor ou lesão e observações privadas.
- **Fluxo alternativo — desvincular aluno:**
  1. Personal escolhe "Desvincular".
  2. Sistema pede confirmação.
  3. Sistema encerra o vínculo; o aluno perde acesso ao treino e aos dados do personal.
- **Regras de negócio:**
  - RN-08.1: **[DECIDIDO]** ao desvincular, o histórico continua na conta do aluno (RN-06.2). O personal que desvinculou **perde o acesso** aos treinos e ao histórico do ex-aluno.
  - RN-08.2: **[DECIDIDO]** o consentimento de compartilhamento é dado na caixa do questionário (RN-07.2) e é **obrigatório para o aluno avançar**. Enquanto estiver vigente, o personal pode montar e publicar treinos, ver o questionário, as medições e os dados de treino, e manter observações privadas. As observações **seguem para o próximo personal vinculado**. Revogação (em "Meu perfil", UC-17): **[PROPOSTA — validar]** o personal perde acesso aos dados de saúde e não pode criar nem editar treinos do aluno; o treino já publicado continua visível ao aluno; as observações ficam ocultas, não apagadas; o vínculo continua até ser encerrado.
  - RN-08.3: lista de alunos mostra apenas vínculos ativos.
  - RN-08.4: **[DECIDIDO]** status exibidos ao personal. **Questionário:** Respondido, Pendente (sem resposta) ou Alterado hoje. **Treino:** Publicado (há plano publicado cobrindo hoje), Pendente (sem plano publicado vigente) ou Rascunho (há rascunho e nenhum publicado).
- **Fluxos de erro:**
  - E-08.1: aluno não encontrado (já desvinculado em outra sessão) → atualizar lista e informar.
  - E-08.2: falha ao desvincular → vínculo permanece ativo e usuário é informado.

---

### UC-09 — Analisar questionário do aluno

- **Ator principal:** Personal Trainer
- **Pré-condição:** aluno vinculado com questionário respondido.
- **Fluxo principal:**
  1. Personal abre o detalhe do aluno.
  2. Sistema exibe o questionário em formato de resumo: peso, altura, IMC calculado, objetivo, disponibilidade, restrições e alertas.
  3. Personal usa as informações para montar o treino (UC-10), inclusive treinos alternativos.
- **Regras de negócio:**
  - RN-09.1: sistema destaca **alertas** quando houver restrição ou problema de saúde informado. **[DECIDIDO]** exigir que o personal reconheça o alerta antes de publicar o treino.
  - RN-09.2: IMC é calculado automaticamente e exibido como apoio, não como diagnóstico.
  - RN-09.3: exibir a versão mais recente do questionário (ver RN-07.4 quanto ao histórico).
- **Fluxos de erro:**
  - E-09.1: questionário ainda não respondido → exibir "Aguardando resposta do aluno" e impedir acesso a dados inexistentes.

---

### UC-10 — Montar treino semanal

- **Ator principal:** Personal Trainer
- **Pré-condição:** aluno vinculado.
- **Descrição:** o treino é montado **por dia da semana**. A semana começa no **domingo** **[DECIDIDO]**.
- **Fluxo principal:**
  1. Personal abre o aluno e escolhe "Montar treino".
  2. Personal seleciona os dias da semana que deseja montar (ex.: seg, ter, qua, sex).
  3. Para cada dia selecionado, monta o treino informando, para cada exercício: nome, séries, repetições ou tempo, carga sugerida (opcional), descanso e observação; e informa a duração estimada do treino do dia, em minutos (RN-10.11).
  4. Personal define **por quantas semanas** quer manter esse mesmo treino, sem precisar refazê-lo toda semana (ex.: 1, 4, 8 semanas ou "até alterar").
  5. Personal publica o treino.
  6. Sistema notifica o aluno que há treino novo.
- **Fluxo alternativo — substituição e treino alternativo:**
  1. Ao montar o treino, personal **decide** se coloca opções de substituição **por exercício**, indicando as alternativas. A opção não é obrigatória.
  2. Personal pode criar uma **versão alternativa** indicada como "alternativo", com motivo opcional: lesão, dor, restrição ou problema de saúde.
  3. Aluno vê apenas o que o personal habilitou, identificado como alternativo ou substituível. Não há substituição sem essa opção.
- **Fluxos alternativos adicionais:**
  - Editar treino publicado.
  - Duplicar treino de semana anterior.
  - Excluir treino (com confirmação).
  - Salvar como modelo (ver seção 6).
- **Regras de negócio:**
  - RN-10.1: um treino deve ter ao menos um dia com ao menos um exercício para ser publicado.
  - RN-10.2: séries e repetições são números inteiros positivos. **[DECIDIDO]** carga é **opcional**; quando informada, aceita decimal em kg.
  - RN-10.3: **[DECIDIDO]** ao alterar um treino publicado, o aluno vê a versão nova **imediatamente**.
  - RN-10.4: **[DECIDIDO]** exercícios já marcados como concluídos na semana são preservados quando o exercício continuar existindo na nova versão
  - RN-10.5: **[DECIDIDO]** a semana **exibida** começa no **domingo** (RN-11.5). A vigência do treino não depende do dia da semana (RN-10.12).
  - RN-10.6: rascunho não é visível ao aluno; apenas treino publicado.
  - RN-10.7: **[DECIDIDO]** a ordem dos exercícios é definida pelo personal; o aluno não pode alterá-la.
  - RN-10.8: treino alternativo e substituição sempre indicam que são alternativos; o original permanece registrado. **[DECIDIDO]** o personal decide se são a mesma funcionalidade ou funcionalidades separadas. A substituição fica registrada no histórico como "substituído"
  - RN-10.9: recorrência por semanas (passo 4): quando o prazo termina, **[DECIDIDO]** o treino volta ao treino padrão publicado imediatamente anterior ao que venceu. Se não houver, o aluno vê "Aguarde seu personal" (E-11.1). O personal é notificado.
  - RN-10.10: **[DECIDIDO]** a substituição é **por exercício**. O aluno só pode substituir um exercício se o personal tiver habilitado a opção nele, na montagem do treino.
  - RN-10.11: **[DECIDIDO]** a duração estimada do treino de cada dia é informada pelo personal, em minutos inteiros (proposta: 5 a 240). É obrigatória para publicar o dia. Não é calculada pelo sistema.
  - RN-10.12: **[DECIDIDO]** a vigência começa no **momento da publicação**, não no início da semana. Se o personal publicar numa quarta-feira, o aluno vê o treino a partir dali. O prazo de "manter por N semanas" conta a partir da data de publicação.
- **Fluxos de erro:**
  - E-10.1: publicar sem exercícios → bloquear e indicar o dia vazio.
  - E-10.2: valor inválido em série, repetição ou carga → erro no campo.
  - E-10.3: falha ao publicar → mantém rascunho e avisa o personal.
  - E-10.4: aluno desvinculado durante a montagem → bloquear salvamento e informar.
  - E-10.5: aluno sem consentimento de compartilhamento vigente (RN-08.2) → bloquear criação, edição e publicação, com a mensagem "Este aluno ainda não autorizou o compartilhamento de dados."

---

### UC-11 — Visualizar treino semanal (aluno)

- **Ator principal:** Aluno
- **Pré-condição:** vínculo ativo.
- **Fluxo principal:**
  1. Aluno acessa o painel.
  2. Sistema exibe o treino da semana atual (domingo a sábado), organizado por dia.
  3. Aluno seleciona o dia e vê a lista de exercícios na ordem definida pelo personal, com séries, repetições, carga (se houver), descanso, observações e indicação de treino alternativo ou substituível.
- **Regras de negócio:**
  - RN-11.1: **[DECIDIDO]** se o treino da semana atual não estiver publicado, o aluno vê o **treino anterior**.
  - RN-11.2: aluno vê apenas treinos publicados, nunca rascunhos.
  - RN-11.3: carga não informada pelo personal é exibida como "sem carga definida".
  - RN-11.4: aluno não pode reordenar exercícios; se precisar, deve consultar o personal, que altera (RN-10.7).
  - RN-11.5: **[DECIDIDO]** cada dia mostra o treino **vigente naquele dia** (RN-10.12). Dias da semana anteriores à publicação mostram o treino anterior (RN-11.1), se existir; caso contrário, "Sem treino neste dia".
- **Fluxos de erro:**
  - E-11.1: nenhum treino publicado (nem anterior) → mensagem orientando a aguardar o personal.
  - E-11.2: vínculo encerrado → acesso bloqueado e tela informando que não há mais vínculo ativo.

---

### UC-12 — Marcar exercícios concluídos durante o treino

- **Ator principal:** Aluno
- **Pré-condição:** treino do dia atual visível.
- **Fluxo principal:**
  1. Aluno abre o treino do dia e escolhe "Iniciar treino" (modo de treino em andamento, com cronômetro de descanso). O sistema registra o início da sessão do dia (RN-12.8).
  2. Para cada exercício feito, aluno marca como concluído.
  3. Sistema salva cada marcação imediatamente.
  4. Aluno pode registrar a carga efetivamente usada e um comentário no exercício.
  5. Ao concluir todos os exercícios, sistema registra o fim da sessão e exibe a mensagem de conclusão com o tempo total (RN-12.8, RN-12.9).
- **Regras de negócio:**
  - RN-12.1: a marcação é salva por aluno, exercício e data; não é compartilhada entre alunos.
  - RN-12.2: aluno pode desmarcar um exercício (corrigir erro) no mesmo dia.
  - RN-12.3: marcações ficam disponíveis para o personal como histórico de aderência (UC-08). **[DECIDIDO]** a conclusão de treino **não gera notificação** ao personal; ele consulta na aba do aluno, se quiser.
  - RN-12.4: **[DECIDIDO]** aluno só pode marcar exercícios do **dia atual**. **[DECIDIDO: 00H]** o dia muda à meia-noite no fuso de Brasília (`America/Sao_Paulo`).
  - RN-12.5: **[DECIDIDO]** aluno registra a **carga realizada** por exercício; o personal visualiza e usa no ajuste da próxima semana.
  - RN-12.6: comentário do aluno no exercício é visível ao personal, que responde no próprio treino (seção 6).
  - RN-12.7: aluno pode substituir um exercício somente quando habilitado pelo personal (RN-10.10). **[DECIDIDO]** registrar a substituição no histórico (ver RN-10.8).
  - RN-12.8: **[DECIDIDO]** a sessão do dia tem início ("Iniciar treino") e fim (todas as séries concluídas). O tempo total é fim − início; enquanto a sessão está em andamento, é agora − início. Uma sessão por aluno por dia.
  - RN-12.9: **[DECIDIDO]** o treino do dia está **concluído** quando todas as séries de todos os exercícios estão marcadas. Desmarcar uma série reabre a sessão.
  - RN-12.10: o personal vê, no detalhe do aluno, a duração estimada (RN-10.11) e o tempo realizado (RN-12.8).
- **Fluxos de erro:**
  - E-12.1: falha de conexão ao marcar → mostrar a marcação como pendente e reenviar automaticamente quando a conexão voltar.
  - E-12.2: treino alterado pelo personal durante a execução → recarregar lista, preservando marcações de exercícios que continuam existindo.
  - E-12.3: vínculo encerrado durante a execução → bloquear novas marcações.
  - E-12.4: tentativa de marcar exercício de outro dia → bloquear com mensagem explicativa.

---

### UC-13 — Encerrar sessão

- **Ator principal:** Personal Trainer, Aluno
- **Fluxo principal:** usuário escolhe "Sair" (em "Meu perfil", UC-17); sistema encerra a sessão e retorna à tela inicial.
- **Regras de negócio:** **[DECIDIDO]** ao trocar a senha, todas as sessões são encerradas em **todos os dispositivos**.
- **Fluxos de erro:** em caso de falha de rede, a sessão local é encerrada mesmo assim.

---

### UC-14 — Recuperar senha

- **Ator principal:** Personal Trainer, Aluno
- **Pré-condição:** conta com e-mail cadastrado e senha definida. (Não citado no briefing; incluído por ser necessário para login por e-mail e senha.)
- **Fluxo principal:**
  1. Usuário escolhe "Esqueci minha senha" e informa o e-mail.
  2. Sistema envia link de redefinição com validade limitada.
  3. Usuário define nova senha seguindo a política (RN-02.2).
- **Regras de negócio:**
  - RN-14.1: link de redefinição é de uso único e expira em tempo curto **[DECIDIDO: 30 minutos]**.
  - RN-14.2: a resposta ao pedido é sempre a mesma, existindo ou não o e-mail.
  - RN-14.3: **[DECIDIDO]** conta criada apenas com Google: pode definir senha pelo fluxo de recuperação
  - RN-14.4: a troca de senha encerra as sessões em todos os dispositivos (ver UC-13).
- **Fluxos de erro:**
  - E-14.1: link expirado ou já usado → oferecer novo pedido.
  - E-14.2: nova senha igual à anterior → recusar.

---

### UC-15 — Excluir conta

- **Ator principal:** Personal Trainer, Aluno
- **Pré-condição:** usuário autenticado. Acessado em "Meu perfil" (UC-17). (Incluído por ser funcionalidade selecionada na seção 6 e exigência da LGPD.)
- **Fluxo principal:**
  1. Usuário escolhe "Excluir minha conta".
  2. Sistema explica o que será apagado e pede confirmação com senha.
  3. Sistema encerra vínculos ativos, apaga ou anonimiza os dados conforme as regras abaixo e remove a conta.
- **Regras de negócio:**
  - RN-15.1: **[DECIDIDO]** ao excluir a conta do aluno, o histórico é apagado junto. Também são apagadas as observações privadas do personal sobre esse aluno.
  - RN-15.2: para personal, alunos vinculados são desvinculados antes da exclusão.
  - RN-15.3: exclusão é irreversível após período de carência **[DECIDIDO:30 dias]**.
- **Fluxos de erro:**
  - E-15.1: senha incorreta → não excluir.

---

### UC-16 — Relatar dor ou lesão durante o treino

- **Ator principal:** Aluno
- **Destinatário:** Personal Trainer vinculado
- **Pré-condição:** aluno com vínculo ativo e treino visível.
- **Fluxo principal:**
  1. Aluno escolhe "Relatar dor ou lesão", no treino do dia ou em um exercício específico.
  2. Informa a intensidade **[DECIDIDO: escala]** e, opcionalmente, uma descrição.
  3. Sistema salva o relato e envia alerta **somente ao personal vinculado**, por e-mail (sem o texto do relato) e na faixa de alerta do painel.
  4. Personal recebe o alerta, **altera o treino na hora** e a alteração aparece imediatamente para o aluno (RN-10.3).
- **Regras de negócio:**
  - RN-16.1: **[DECIDIDO]** o alerta de dor ou lesão é enviado **somente ao profissional**. Não é enviado a outros usuários.
  - RN-16.2: **[DECIDIDO]** o relato não altera o treino automaticamente; quem altera é o personal, na hora. **[DECIDIDO]** o prazo esperado de resposta do personal é de **5 horas**. O aluno **não é avisado** de que o relato foi recebido.
  - RN-16.3: o relato fica registrado no histórico do aluno (RN-06.2). **[DECIDIDO]** o relato é transferido ao novo personal.
  - RN-16.4: o relato é independente da regra de conclusão de treino (RN-12.3): gera alerta, mesmo que o treino não seja concluído.
- **Fluxos de erro:**
  - E-16.1: falha no envio → manter o relato como pendente e reenviar automaticamente.
  - E-16.2: vínculo encerrado antes do envio → o relato fica somente no histórico do aluno; não é enviado ao personal anterior (RN-08.1).

---

### UC-17 — Gerir "Meu perfil"

- **Ator principal:** Personal Trainer, Aluno
- **Pré-condição:** usuário autenticado com conta confirmada.
- **Descrição:** a aba "Meu perfil" reúne as configurações da conta. Está disponível para personal e aluno, com as ações abaixo. O aluno tem uma ação extra, trocar de personal.
- **Fluxo — alterar nome:**
  1. Usuário edita o nome.
  2. Sistema valida (RN-02.4) e salva.
- **Fluxo — trocar senha:**
  1. Usuário informa a senha atual, a nova senha e a confirmação.
  2. Sistema valida a senha atual e a política (RN-02.2).
  3. Sistema troca a senha e encerra **todas** as sessões, inclusive a atual (RN-14.4). O usuário entra de novo.
- **Fluxo — trocar e-mail:**
  1. Usuário informa o novo e-mail e a senha atual.
  2. Sistema envia um link de confirmação ao **novo** e-mail (24 horas, uso único).
  3. Usuário confirma pelo link. Sistema troca o e-mail e avisa o e-mail anterior.
- **Fluxo — trocar personal (aluno):** ver UC-06, fluxo alternativo.
- **Fluxo — exportar meus dados:** usuário pede e recebe um arquivo com os próprios dados (cadastro, questionário, medições, treinos e execuções).
- **Fluxo — sair:** ver UC-13.
- **Fluxo — excluir conta:** ver UC-15.
- **Regras de negócio:**
  - RN-17.1: trocar a senha exige a senha atual. Conta criada só com Google não tem senha atual: define a senha pelo fluxo de RN-14.3, sem senha atual.
  - RN-17.2: a troca de senha encerra todas as sessões (RN-14.4).
  - RN-17.3: o novo e-mail só vale depois de confirmado (regra de UC-02-A). Até lá, vale o e-mail anterior.
  - RN-17.4: **[PROPOSTA — validar]** contas criadas com Google não trocam o e-mail, porque o e-mail vem do provedor.
  - RN-17.5: **[PROPOSTA — validar]** ao confirmar a troca de e-mail, o e-mail anterior recebe um aviso.
  - RN-17.6: a exportação pode ser pedida uma vez a cada 24 horas.
  - RN-17.7: alterar o nome segue a regra RN-02.4 (entre 2 e 100 caracteres). Não exige senha atual nem confirmação de e-mail.
- **Fluxos de erro:**
  - E-17.1: senha atual incorreta → "Senha atual incorreta." Conta as tentativas (RN-03.1).
  - E-17.2: novo e-mail já em uso → "Não foi possível usar este e-mail." Sem revelar a conta existente (RN-03.3).
  - E-17.3: link de confirmação expirado ou já usado → oferecer novo envio.
  - E-17.4: nova senha igual à atual → recusar (E-14.2).
  - E-17.5: exportação pedida antes de 24 horas → mensagem informando quando será possível.

---

### UC-18 — Cadastrar exercício próprio

- **Ator principal:** Personal Trainer
- **Pré-condição:** personal autenticado, na biblioteca de exercícios (UC-10).
- **Descrição:** o personal cria exercícios que não estão na biblioteca da plataforma, para usar nos treinos.
- **Fluxo principal:**
  1. Personal escolhe "Novo exercício" na biblioteca.
  2. Informa nome, grupo muscular, equipamento (opcional) e imagem (opcional).
  3. Sistema valida e salva.
  4. O exercício fica disponível na biblioteca do personal e pode ser usado em treinos.
- **Fluxos alternativos:**
  - Editar nome, grupo, equipamento ou imagem de um exercício próprio.
  - Excluir um exercício próprio (com confirmação).
- **Regras de negócio:**
  - RN-18.1: exercícios criados por um personal ficam visíveis só para ele.
  - RN-18.2: **[PROPOSTA — validar]** excluir um exercício o remove da biblioteca, mas não apaga treinos nem histórico que o usam.
  - RN-18.3: exercícios pré-prontos da plataforma são somente leitura para o personal.
  - RN-18.4: carga, séries e repetições **não** fazem parte do exercício. São definidas em cada treino (UC-10).
  - RN-18.5: imagem aceita JPG, PNG ou WebP, até 5 MB. A plataforma converte para WebP.
- **Fluxos de erro:**
  - E-18.1: já existe exercício com o mesmo nome na biblioteca do personal → aviso "Já existe um exercício com este nome. Salvar mesmo assim?"
  - E-18.2: nome vazio ou fora de 2 a 100 caracteres → erro no campo.
  - E-18.3: imagem em formato inválido ou acima de 5 MB → erro no campo.

---

### UC-19 — Gerir modelos de treino

- **Ator principal:** Personal Trainer
- **Pré-condição:** personal autenticado.
- **Descrição:** modelo é um treino reutilizável, guardado pelo personal. Não é visível ao aluno.
- **Fluxo — salvar como modelo:**
  1. No editor do treino (UC-10), personal escolhe "Salvar como modelo".
  2. Informa o nome do modelo.
  3. Sistema copia dias, exercícios, séries, repetições, cargas, descanso, substituições e duração, sem vincular a nenhum aluno.
- **Fluxo — usar modelo com aluno:**
  1. Personal abre "Modelos de treino" e escolhe um modelo.
  2. Escolhe "Usar com aluno" e seleciona o aluno.
  3. Sistema cria um rascunho de treino para o aluno, com cópia do modelo.
  4. Personal ajusta o rascunho e publica (UC-10).
- **Fluxos alternativos:** editar, duplicar e excluir modelos. Excluir pede confirmação e não altera treinos já criados a partir do modelo.
- **Regras de negócio:**
  - RN-19.1: o modelo pertence ao personal e nunca é visível ao aluno.
  - RN-19.2: usar o modelo cria uma **cópia**. Alterar o modelo depois não muda treinos de alunos.
  - RN-19.3: usar o modelo com um aluno exige consentimento vigente (E-10.5).
  - RN-19.4: **[PROPOSTA — validar]** modelo precisa de ao menos um dia com exercício para ser salvo.
- **Fluxos de erro:**
  - E-19.1: modelo sem exercícios → bloquear o salvamento, indicando o dia vazio.
  - E-19.2: aluno desvinculado ao aplicar o modelo → mesmo tratamento de E-10.4.

---

### UC-20 — Ver relatórios de aderência

- **Ator principal:** Personal Trainer
- **Pré-condição:** personal autenticado com alunos vinculados.
- **Descrição:** o menu "Relatórios" mostra como os alunos estão seguindo os treinos.
- **Fluxo principal:**
  1. Personal abre "Relatórios".
  2. Escolhe o período (semana atual, últimas 4 semanas ou mês) e o aluno (todos ou um específico).
  3. Sistema exibe: aderência (séries concluídas sobre séries planejadas), treinos concluídos sobre planejados, evolução de carga por exercício, alertas de dor no período e alunos sem treino publicado.
- **Regras de negócio:**
  - RN-20.1: **[DECIDIDO]** aderência = séries concluídas ÷ séries planejadas, somando apenas os dias em que o treino estava vigente (RN-10.12).
  - RN-20.2: dados de treino e de execução são vistos com vínculo ativo. Dados de saúde e medições exigem também consentimento vigente (RN-08.2).
  - RN-20.3: **[DECIDIDO]** a aderência é calculada sob demanda; não há resumo armazenado no MVP.
  - RN-20.4: relatórios não geram notificação.
- **Fluxos de erro:**
  - E-20.1: período sem dados → "Sem dados neste período".

---

### UC-21 — Acompanhar progresso e registrar medições

- **Ator principal:** Aluno (próprio histórico). Personal Trainer, com vínculo ativo e consentimento vigente, em modo de leitura.
- **Pré-condição:** aluno autenticado e vinculado.
- **Descrição:** a aba "Progresso" mostra a evolução do aluno ao longo do tempo. O histórico de peso e medidas é registrado aqui.
- **Fluxo principal:**
  1. Aluno abre a aba "Progresso".
  2. Vê o gráfico e a tabela de medições, a aderência da semana e a evolução de carga por exercício.
  3. Escolhe "Registrar medição", seleciona o tipo, informa o valor e a data (padrão: hoje).
  4. Sistema salva a medição no histórico.
- **Tipos de medição [PROPOSTA — validar]:** peso (kg), cintura (cm), quadril (cm), braço (cm), coxa (cm).
- **Regras de negócio:**
  - RN-21.1: medições são **histórico**. Cada registro tem data própria. Há um registro por tipo e por dia: no mesmo dia, o novo valor substitui o anterior, inclusive o gravado pelo questionário (RN-07.6).
  - RN-21.2: salvar o questionário com peso registra uma medição de peso automaticamente (RN-07.6).
  - RN-21.3: **[PROPOSTA — validar]** o aluno pode corrigir ou excluir uma medição que ele mesmo registrou.
  - RN-21.4: **[PROPOSTA — validar]** peso entre 20 e 300 kg; medidas entre 20 e 250 cm.
  - RN-21.5: medições são dados corporais. O personal as vê só com vínculo ativo e consentimento vigente (RN-08.2). O personal seguinte tem acesso ao histórico completo, inclusive medições, desde que haja consentimento vigente (RN-06.2, RN-08.2).
- **Fluxos de erro:**
  - E-21.1: valor fora da faixa → mensagem com a faixa aceita.
  - E-21.2: data futura → erro no campo.

---

### UC-22 — Responder comentário do aluno

- **Ator principal:** Personal Trainer
- **Pré-condição:** aluno com vínculo ativo, consentimento vigente e comentário registrado em exercício (UC-12, passo 4).
- **Fluxo principal:**
  1. Personal abre o detalhe do aluno (aba de treino) ou o alerta de dor.
  2. Vê os comentários com a data e o exercício.
  3. Escolhe "Responder" e escreve a resposta (até 500 caracteres).
  4. Sistema salva. A resposta aparece para o aluno no exercício.
- **Regras de negócio:**
  - RN-22.1: uma resposta por comentário. O personal pode editá-la depois; a edição fica marcada como "editado".
  - RN-22.2: **[PROPOSTA — validar]** o aluno não recebe notificação da resposta. Ele vê no treino, como na conclusão de treino (RN-12.3).
  - RN-22.3: só o personal com vínculo ativo responde. O personal anterior vê os comentários como histórico, sem responder.
- **Fluxos de erro:**
  - E-22.1: comentário já removido ou inexistente → atualizar a lista e informar.
  - E-22.2: aluno desvinculado antes de a resposta ser salva → bloquear e informar (mesmo tratamento de E-12.3).

---

## 5. Requisitos não funcionais citados

- **Segurança:** senhas com hash, HTTPS obrigatório, proteção contra força bruta (RN-03.1), código de vínculo difícil de adivinhar (RN-04.2).
- **Privacidade (LGPD):** dados de saúde e corporais são sensíveis; exigir consentimento (RN-07.2), permitir exclusão de conta (UC-15) e exportação dos dados do próprio usuário **[DECIDIDO]**.
- **Responsividade:** o aluno provavelmente usará o celular na academia; interface deve funcionar bem em telas pequenas.
- **Tolerância a queda de conexão:** a marcação de exercícios deve tolerar queda de conexão enquanto a página está aberta (E-12.1). O sistema é web, sem funcionamento offline com a página fechada.
- **Formato:** web responsiva para aluno (celular) e personal (computador). Não é app.
- **Autonomia:** a plataforma não depende de academia específica; o cadastro é independente de qualquer estabelecimento.

---

## 6. Funcionalidades selecionadas e onde entram

Itens com "x" na lista original, com o local onde impactam o sistema. Itens sem "x" estão **fora do escopo**.

| Funcionalidade | Onde entra | Situação |
|---|---|---|
| Alerta de lesão/dor | UC-16. Alerta vai **somente para o personal**, que altera o treino na hora. | Coberto; prazo de resposta em aberto (RN-16.2) |
| Termo de consentimento e política de privacidade | RN-02.7 (aceite de termos), RN-07.2 e RN-08.2 (caixa única de consentimento) | Coberto. Redação final da caixa a validar (RN-07.2) |
| Confirmação de e-mail e recuperação de senha | UC-02-A, UC-14 | Coberto |
| Exclusão de conta | UC-15 (acessada em UC-17) | Coberto |
| Meu perfil: senha, e-mail, exportar dados, sair, trocar personal | UC-17, UC-06 | Coberto |
| Notificações | Novo treino (aluno); questionário respondido ou alterado e alerta de dor (personal). **Conclusão de treino não notifica** o personal. | **[DECIDIDO]** e-mail para todos os avisos. O alerta de dor também aparece na faixa de alerta do painel do personal. Sem push (sistema só para web). |
| Registro de carga realizada | RN-12.5 | Coberto |
| Histórico de evolução (peso, medidas, aderência) | UC-21 (medições com histórico), UC-07 (peso automático), UC-20 (aderência) | Coberto |
| Comentários por exercício | UC-12 (aluno), UC-22 (resposta do personal) | Coberto |
| Biblioteca de exercícios com imagem | UC-18 (cadastro pelo personal) e UC-10 (uso no treino). Vídeo fica fora desta versão. | Coberto |
| Substituir exercício | UC-10 (fluxo alternativo), RN-10.10, RN-12.7. Só existe se o personal habilitar, por exercício. | Coberto em parte (RN-10.8) |
| Modelos de treino (templates) | UC-19, UC-10 (salvar como modelo) | Coberto |
| Duplicar semana anterior | UC-10 | Coberto |
| Relatórios de aderência | UC-20 | Coberto |
| Modo "treino em andamento" com cronômetro | UC-12, passo 1 | Coberto |
| Primeiro acesso do personal | UC-02, passo 6: painel vazio com a mensagem para compartilhar o código (UC-04) | Coberto |
| Modo escuro | Requisito de interface | Coberto em parte |
