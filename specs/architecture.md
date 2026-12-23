# Arquitetura — EloFit

> Documento técnico de referência. Define como o sistema é construído: estilo arquitetural, contextos (DDD), camadas, segurança, comunicação, estrutura de pastas, performance e manutenibilidade.
> Regras de negócio: [use-cases.md](use-cases.md). Modelo de dados: [data-modeling.md](data-modeling.md). Decisões de design: [adr/](adr/).
> Status: **proposta para validação.** Itens marcados em §16 dependem de confirmação do dono do produto.

---

## 0. Resumo executivo

| Pergunta | Resposta |
|---|---|
| Estilo arquitetural | **Monólito modular** com módulos por contexto delimitado (DDD). Não usamos microsserviços. |
| Front-end | SPA em React + Vite + TypeScript, consumindo uma API REST/JSON versionada. |
| Back-end | Node.js + TypeScript + Express, organizado em **camadas DDD** por contexto. |
| Autenticação | **JWT de acesso curto** (10 min) + **refresh token opaco rotativo** guardado no banco, com detecção de reuso. |
| Autorização | Guards (autenticação, papel, conta confirmada) na borda + **políticas de domínio** (vínculo, dono do recurso) no núcleo. |
| Banco | MySQL 8, acessado via Prisma, com transações por caso de uso. |
| Integração assíncrona | **Outbox transacional** de eventos de domínio; entrega de e-mail em processo separado. |
| Comunicação entre contextos | Síncrona por **portas** de aplicação; assíncrona por **eventos** de domínio. Nunca por repositório de outro contexto. |
| Tempo real | Não. Polling de 30 s (ver §12). |

**Princípios que guiam as decisões:**
1. **O domínio é a fonte da verdade.** Regras de negócio vivem em entidades e objetos de valor, não em controllers, middlewares ou SQL.
2. **Segurança por padrão.** Toda rota é negada até que um guard a libere explicitamente.
3. **Fronteiras explícitas.** Cada contexto tem um ponto de entrada público; o resto é privado.
4. **Medir antes de otimizar**, mas projetar desde já as escolhas que são caras de mudar depois (índices, paginação, idempotência, concorrência).
5. **Linguagem ubíqua.** O código usa os termos do negócio em português (`Vinculo`, `Treino`, `RelatoDor`, `Questionario`). Termos técnicos ficam em inglês (`Repository`, `Guard`, `Outbox`).

---

## 1. Estilo arquitetural

### 1.1 Por que monólito modular

Com ~120 usuários previstos, uma equipe pequena e hospedagem gratuita, microsserviços trariam custo operacional (rede, deploy, observabilidade distribuída) sem ganho real.

A modularidade é garantida por **fronteiras de contexto com regras de importação verificadas** (ver §4.4), o que permite extrair um contexto para serviço próprio no futuro, se for necessário.

### 1.2 Mapa de contextos

```
┌─────────────────┐  consulta (porta)   ┌─────────────────┐
│   Identidade    │◀────────────────────│    Vínculo      │
│ (contas, login, │                     │ (código, aluno  │
│  sessões, LGPD) │                     │  ↔ personal)    │
└────────┬────────┘                     └───┬─────────┬───┘
         │ eventos                          │         │ consulta (porta)
         │                       eventos    │         ▼
         │                                  │   ┌─────────────────┐
         │                                  │   │   Anamnese      │
         │                                  │   │ (questionário,  │
         │                                  │   │  consentimentos)│
         │                                  │   └─────────────────┘
         │                                  ▼
         │                         ┌─────────────────┐   evento    ┌─────────────────┐
         │                         │  Treinamento    │────────────▶│   Execução      │
         │                         │ (treinos,       │  consulta   │ (marcações,     │
         │                         │  exercícios)    │◀────────────│  cargas, dor)   │
         │                         └─────────────────┘   (porta)   └─────────────────┘
         ▼                                  ▼                              ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│                       Notificação (consome eventos via outbox)                   │
└──────────────────────────────────────────────────────────────────────────────────┘
```

### 1.3 Contextos delimitados

| Contexto | Responsabilidade | Agregados principais | Casos de uso |
|---|---|---|---|
| **Identidade** | Contas, credenciais, sessões, confirmação de e-mail, recuperação de senha, LGPD da conta | `Usuario`, `Sessao` | UC-02, UC-02-A, UC-03, UC-13, UC-14, UC-15, UC-17 |
| **Vínculo** | Código do personal, vínculo ativo, troca e desvinculação | `Personal` (código), `Vinculo` | UC-04, UC-05, UC-06, UC-08 (desvincular) |
| **Anamnese** | Questionário do aluno e consentimentos | `Questionario` | UC-07, UC-09 |
| **Treinamento** | Treinos semanais, dias, itens, substituições, biblioteca de exercícios | `Treino`, `Exercicio` | UC-10, UC-11 |
| **Execução** | Marcações de séries, cargas, comentários, relatos de dor, histórico | `SessaoTreino`, `RelatoDor` | UC-12, UC-16 |
| **Notificação** | Montar e enviar e-mails a partir de eventos | `Mensagem` (sem agregado rico) | Transversal |

**Núcleo (core):** Treinamento e Execução. **Suporte:** Vínculo e Anamnese. **Genérico:** Identidade e Notificação.

### 1.4 Mapa de integração entre contextos

| Origem → Destino | Tipo | Mecanismo | Exemplo |
|---|---|---|---|
| Vínculo → Identidade | Síncrono | Porta `ContaPort` | Vínculo precisa saber o papel do usuário |
| Execução → Vínculo | Síncrono | Porta `AcessoVinculoPort` | Verificar se o personal pode ver a execução |
| Execução → Treinamento | Síncrono | Porta `TreinoVigentePort` | Validar que o item de treino existe e pertence ao aluno |
| Treinamento → Notificação | Assíncrono | Evento `TreinoPublicado` via outbox | Avisar o aluno |
| Execução → Notificação | Assíncrono | Evento `RelatoDorRegistrado` via outbox | Avisar o personal |
| Vínculo → Treinamento | Assíncrono | Evento `VinculoEncerrado` via outbox | Bloquear edição de treino de aluno desvinculado (E-10.4) |
| Identidade → Notificação | Assíncrono | Evento `CadastroCriado`, `SenhaRedefinida` | E-mails de conta |

**Regra:** a porta é uma **interface definida no contexto consumidor** e implementada no contexto fornecedor (ou na infraestrutura). Assim, o consumidor não depende da implementação.

---

## 2. Arquitetura em camadas (dentro de cada contexto)

```
┌───────────────────────────────────────────────────────────────┐
│ INTERFACE (apresentação)                                      │
│ rotas, controllers, guards HTTP, schemas Zod de entrada,      │
│ mapeamento de erros → Problem Details                         │
├───────────────────────────────────────────────────────────────┤
│ APLICAÇÃO                                                     │
│ casos de uso (comandos e consultas), DTOs, portas,            │
│ orquestração de transações e eventos                          │
├───────────────────────────────────────────────────────────────┤
│ DOMÍNIO                                                       │
│ agregados, entidades, objetos de valor, serviços de domínio,  │
│ políticas, eventos de domínio, interfaces de repositório      │
├───────────────────────────────────────────────────────────────┤
│ INFRAESTRUTURA                                                │
│ repositórios Prisma, adaptadores (JWT, bcrypt, Google,        │
│ Resend, Cloudinary), outbox, relógio, logger                  │
└───────────────────────────────────────────────────────────────┘
```

### 2.1 Regra de dependência

- **Domínio** não importa nada de outras camadas. Nem Express, nem Prisma, nem `jose`.
- **Aplicação** importa apenas o domínio e as próprias portas.
- **Interface** importa aplicação (casos de uso e DTOs). Nunca importa entidades de domínio diretamente nas respostas.
- **Infraestrutura** implementa as portas definidas em aplicação e domínio.
- **Composição** (`composicao/container.ts`) é o único lugar que conhece todas as camadas e faz a injeção de dependências.

Verificação automatizada: regra de lint (`eslint-plugin-boundaries`) que reprova importações fora da direção permitida. Ver §4.4.

### 2.2 Comunicação entre camadas

| De → Para | Forma | Regra |
|---|---|---|
| Interface → Aplicação | `caso.executar(comando)` | Comando é um DTO imutável com dados já validados pelo Zod. |
| Aplicação → Domínio | Chamada de método de agregado | Toda mudança de estado passa por um método do agregado. |
| Aplicação → Repositório | Interface do domínio | Um repositório por agregado raiz. |
| Aplicação → Porta externa | Interface da aplicação | Ex.: `TokenPort`, `SenhaHasher`, `EmailSender`, `GoogleAuthPort`. |
| Aplicação → Interface | **Nunca** | A aplicação não sabe que HTTP existe. |
| Domínio → Aplicação | Eventos de domínio | O agregado registra eventos; a aplicação os publica na outbox. |
| Qualquer camada → Infraestrutura | **Nunca diretamente** | Só via porta injetada. |

**Saída:** consultas retornam **view models** (DTOs de leitura), não entidades. Isso evita vazar campos internos (ex.: `senhaHash`) e permite consultas otimizadas (ver §9.2).

---

## 3. Modelagem tática (DDD)

### 3.1 Blocos de construção

| Tipo | Regra | Exemplo |
|---|---|---|
| **Objeto de valor** | Imutável, valida-se no construtor, igualdade por valor | `Email`, `SenhaPlana`, `CodigoVinculo`, `Peso`, `Altura`, `Intensidade`, `DataNascimento` |
| **Entidade** | Identidade própria (`id`), estado mutável dentro do agregado | `ItemTreino`, `DiaTreino`, `MarcacaoSerie` |
| **Agregado** | Raiz com invariantes; único ponto de acesso ao seu interior | `Usuario`, `Vinculo`, `Questionario`, `Treino`, `SessaoTreino`, `RelatoDor` |
| **Serviço de domínio** | Regra que não cabe em um único agregado | `CalculadoraIMC`, `RegraTreinoVigente`, `PoliticaSenha` |
| **Política** | Decisão de autorização expressa em domínio | `PoliticaAcessoAluno`, `PoliticaEdicaoTreino` |
| **Evento de domínio** | Fato ocorrido, no passado | `VinculoCriado`, `TreinoPublicado`, `RelatoDorRegistrado` |
| **Repositório** | Interface por agregado raiz, na camada de domínio | `UsuarioRepositorio`, `TreinoRepositorio` |
| **Fábrica** | Criação de agregado com invariantes complexas | `Treino.rascunho(...)`, `Usuario.cadastrarPersonal(...)` |

### 3.2 Invariantes principais

| Invariante | Onde é garantida | Fonte |
|---|---|---|
| Um aluno tem **no máximo um vínculo ativo** | Domínio (`Vinculo.iniciar`) **e** chave primária da tabela `vinculos_ativos` no banco (ver `data-modeling.md` §3.3.1) | RN-05.2 |
| Um treino só é publicado com ≥ 1 dia e ≥ 1 exercício | `Treino.publicar()` | RN-10.1, E-10.1 |
| Treino com alerta de saúde não confirmado não é publicado | `Treino.publicar()` recebe `AlertaSaudeReconhecido` da política | RN-09.1 |
| Aluno só marca exercícios do dia atual | `SessaoTreino.marcarSerie(data, ...)` com `Relogio` injetado | RN-12.4, E-12.4 |
| Carga é opcional, decimal, positiva quando informada | `Carga` (objeto de valor) | RN-10.2 |
| Séries e repetições são inteiros positivos | `Serie`, `Repeticoes` (objetos de valor) | RN-10.2, E-10.2 |
| Só uma versão de questionário vigente por aluno | `Questionario` é único por aluno (chave de aluno) | RN-07.4 |
| Dados de saúde só são salvos com consentimento vigente | `Questionario.salvar()` exige `ConsentimentoDadosSaude` vigente | RN-07.2, E-07.4 |
| Aluno desvinculado não recebe nova escrita | `Treino` e `SessaoTreino` verificam `PoliticaAcessoAluno` | E-10.4, E-12.3 |

### 3.3 Exemplo de referência (objeto de valor e agregado)

```ts
// domínio/vinculo/CodigoVinculo.ts — objeto de valor imutável
export class CodigoVinculo {
  private static readonly PADRAO = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/; // sem 0/O, 1/I/L (HANDOFF, tela 10; igual ao gerador)

  private constructor(private readonly valor: string) {}

  static gerar(gerador: GeradorAleatorio): CodigoVinculo {
    return new CodigoVinculo(gerador.alfanumerico(8, "ABCDEFGHJKMNPQRSTUVWXYZ23456789"));
  }

  static reconstituir(valor: string): CodigoVinculo {
    if (!CodigoVinculo.PADRAO.test(valor)) throw new CodigoVinculoInvalidoError();
    return new CodigoVinculo(valor);
  }

  equals(outro: CodigoVinculo): boolean {
    return this.valor === outro.valor;
  }

  toString(): string {
    return this.valor;
  }
}
```

```ts
// domínio/vinculo/Vinculo.ts — agregado com invariantes e eventos
export class Vinculo extends AggregateRoot {
  private constructor(
    readonly id: VinculoId,
    readonly personalId: PersonalId,
    readonly alunoId: AlunoId,
    private encerradoEm: Date | null,
    readonly iniciadoEm: Date,
  ) {
    super();
  }

  static iniciar(personalId: PersonalId, alunoId: AlunoId, agora: Date): Vinculo {
    const vinculo = new Vinculo(VinculoId.novo(), personalId, alunoId, null, agora);
    vinculo.registrarEvento(new VinculoCriado(vinculo.id, personalId, alunoId, agora));
    return vinculo;
  }

  get ativo(): boolean {
    return this.encerradoEm === null;
  }

  encerrar(motivo: MotivoEncerramento, agora: Date): void {
    if (!this.ativo) throw new VinculoJaEncerradoError();
    this.encerradoEm = agora;
    this.registrarEvento(new VinculoEncerrado(this.id, this.personalId, this.alunoId, motivo, agora));
  }
}
```

---

## 4. Estrutura de pastas

### 4.1 Repositório

```
projeto/
├── web/                          ← front-end (React + Vite)
├── api/                          ← back-end (este documento)
├── specs/                        ← documentação (use-cases, architecture, data-modeling, adr/, design/)
└── .github/workflows/            ← CI (lint, testes, auditoria de dependências)
```

### 4.2 Back-end (`api/`)

```
api/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── main.ts                   ← bootstrap: carrega config, cria container, sobe HTTP
│   ├── app.ts                    ← fábrica do Express (sem listen; testável)
│   │
│   ├── configuracao/
│   │   ├── env.ts                ← leitura e validação das variáveis (Zod; falha ao iniciar)
│   │   └── constantes.ts         ← prazos e limites de negócio (ex.: DIAS_SESSAO_INATIVA = 7)
│   │
│   ├── compartilhado/            ← kernel: sem dependência de contexto
│   │   ├── dominio/
│   │   │   ├── AggregateRoot.ts
│   │   │   ├── Entidade.ts
│   │   │   ├── ObjetoDeValor.ts
│   │   │   ├── EventoDeDominio.ts
│   │   │   ├── erros/            ← DominioError e subclasses base
│   │   │   └── Relogio.ts        ← porta de tempo (interface)
│   │   ├── aplicacao/
│   │   │   ├── CasoDeUso.ts      ← interface base (executar)
│   │   │   ├── UnidadeDeTrabalho.ts  ← porta de transação
│   │   │   ├── PublicadorDeEventos.ts
│   │   │   └── Paginacao.ts
│   │   ├── infraestrutura/
│   │   │   ├── prisma/           ← PrismaClient singleton, UnidadeDeTrabalhoPrisma
│   │   │   ├── outbox/           ← OutboxRepositorio, ProcessadorOutbox
│   │   │   ├── logger/           ← pino com redação de dados sensíveis
│   │   │   └── RelogioSistema.ts
│   │   └── interface/
│   │       ├── http/
│   │       │   ├── guards/       ← Guard (interface) e guards genéricos
│   │       │   ├── middlewares/  ← requestId, helmet, cors, rateLimit, validar(schema)
│   │       │   ├── erros/        ← ManipuladorDeErros → Problem Details
│   │       │   └── ControladorBase.ts
│   │
│   ├── contextos/
│   │   ├── identidade/
│   │   │   ├── index.ts          ← API pública do contexto (único ponto de importação externa)
│   │   │   ├── dominio/
│   │   │   │   ├── Usuario.ts            ← agregado raiz
│   │   │   │   ├── Sessao.ts             ← agregado (família de refresh tokens)
│   │   │   │   ├── Email.ts              ← objeto de valor
│   │   │   │   ├── SenhaPlana.ts         ← objeto de valor (política RN-02.2)
│   │   │   │   ├── HashSenha.ts          ← objeto de valor (hash, nunca exposto)
│   │   │   │   ├── Papel.ts              ← enum: PERSONAL | ALUNO
│   │   │   │   ├── UsuarioRepositorio.ts ← porta (interface)
│   │   │   │   ├── SessaoRepositorio.ts
│   │   │   │   └── eventos/
│   │   │   ├── aplicacao/
│   │   │   │   ├── casos-de-uso/
│   │   │   │   │   ├── CadastrarPersonal.ts
│   │   │   │   │   ├── CadastrarAluno.ts
│   │   │   │   │   ├── Entrar.ts
│   │   │   │   │   ├── RenovarSessao.ts
│   │   │   │   │   ├── Sair.ts
│   │   │   │   │   ├── ConfirmarEmail.ts
│   │   │   │   │   ├── SolicitarRedefinicaoSenha.ts
│   │   │   │   │   ├── RedefinirSenha.ts
│   │   │   │   │   ├── TrocarSenha.ts
│   │   │   │   │   ├── ExportarDadosConta.ts
│   │   │   │   │   └── ExcluirConta.ts
│   │   │   │   ├── portas/
│   │   │   │   │   ├── TokenAcessoPort.ts      ← emitir/validar JWT
│   │   │   │   │   ├── HasherSenhaPort.ts
│   │   │   │   │   ├── GoogleAuthPort.ts
│   │   │   │   │   └── TokenEmailPort.ts       ← tokens de confirmação e recuperação
│   │   │   │   └── dto/
│   │   │   ├── infraestrutura/
│   │   │   │   ├── PrismaUsuarioRepositorio.ts
│   │   │   │   ├── PrismaSessaoRepositorio.ts
│   │   │   │   ├── JoseTokenAcesso.ts
│   │   │   │   ├── BcryptHasher.ts
│   │   │   │   └── GoogleOAuthAdaptador.ts
│   │   │   └── interface/
│   │   │       ├── AutenticacaoController.ts
│   │   │       ├── ContaController.ts
│   │   │       ├── rotas.ts
│   │   │       └── schemas/      ← Zod de entrada
│   │   │
│   │   ├── vinculo/              ← mesma estrutura (dominio, aplicacao, infraestrutura, interface)
│   │   ├── anamnese/             ← mesma estrutura
│   │   ├── treinamento/          ← mesma estrutura; inclui biblioteca de exercícios
│   │   ├── execucao/             ← mesma estrutura
│   │   └── notificacao/
│   │       ├── aplicacao/
│   │       │   ├── manipuladores/    ← um por evento (ex.: AoRelatoDorRegistrado)
│   │       │   └── ProcessarOutbox.ts
│   │       ├── infraestrutura/
│   │       │   ├── ResendEmailAdaptador.ts
│   │       │   └── templates/        ← HTML por tipo de e-mail (pt-BR)
│   │
│   ├── composicao/
│   │   ├── container.ts          ← injeção de dependências manual (único que conhece tudo)
│   │   └── rotas.ts              ← monta as rotas de todos os contextos em /api/v1
│   │
│   └── processos/                ← entrypoints secundários
│       └── processar-outbox.ts   ← executado pelo cron externo (ver §10)
│
└── test/
    ├── unidade/                  ← domínio e aplicação com repositórios em memória
    ├── integracao/               ← repositórios Prisma contra MySQL real (Docker)
    ├── permissoes/               ← tabela da matriz de permissões (§6.5), uma linha por caso
    └── e2e/                      ← HTTP com Supertest, fluxos completos
```

### 4.3 Convenções de nomenclatura

| Item | Convenção | Exemplo |
|---|---|---|
| Arquivos de classe | PascalCase | `Vinculo.ts` |
| Casos de uso | Verbo no infinitivo + objeto | `CadastrarAluno.ts` |
| Controladores | `<Contexto>Controller` | `VinculoController.ts` |
| Portas | sufixo `Port` | `TokenAcessoPort` |
| Adaptadores de infra | prefixo da tecnologia | `PrismaUsuarioRepositorio`, `ResendEmailAdaptador` |
| Eventos | particípio passado | `VinculoEncerrado` |
| Erros de domínio | sufixo `Error` | `VinculoJaEncerradoError` |
| Schemas de entrada | sufixo `Schema` | `CadastrarAlunoSchema` |
| Código de erro público | `DOMINIO.CODIGO` | `VINCULO.CODIGO_INVALIDO` (ver §7.4) |

### 4.4 Regras de fronteira verificadas

- `contextos/A` não importa de `contextos/B`, exceto por `contextos/B/index.ts`.
- Nenhuma camada de `dominio/` importa de `infraestrutura/`, `interface/` ou pacotes de terceiros (exceto utilitários puros).
- `interface/` não importa de `infraestrutura/`.
- Verificação por `eslint-plugin-boundaries` no CI. Violação quebra o build.

---

## 5. Segurança e autenticação (JWT)

### 5.1 Modelo de tokens

| Token | Formato | Vida | Onde fica | Para quê |
|---|---|---|---|---|
| **Access token** | JWT assinado (HS256, `kid` no header) | **10 minutos** | Memória do front (nunca `localStorage`) | Autenticar cada requisição via `Authorization: Bearer` |
| **Refresh token** | String aleatória de 256 bits (opaca) | Até **7 dias sem uso** (ver §5.4) | Cookie `httpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/v1/auth` | Renovar o access token |

**Por que dois tokens:** o access token curto limita o dano de um vazamento. O refresh token no banco permite revogação real, algo que um JWT sozinho não oferece.

### 5.2 Claims do access token

```json
{
  "iss": "elofit-api",
  "aud": "elofit-web",
  "sub": "<usuarioId UUID>",
  "sid": "<sessaoId UUID>",
  "papel": "PERSONAL | ALUNO",
  "iat": 1760000000,
  "exp": 1760000600,
  "jti": "<UUID único>"
}
```

- **Não** há dados pessoais nas claims (nome, e-mail, saúde). O JWT é apenas identificação.
- `sid` permite revogar uma sessão específica consultando o banco quando necessário.
- Algoritmo fixo em **HS256**. A verificação rejeita qualquer outro `alg`, inclusive `none`.
- Chave em variável de ambiente, com no mínimo 256 bits. Suporte a **rotação**: o `kid` aponta para a chave ativa; chaves antigas ficam válidas até o último token expirar.

### 5.3 Fluxo de autenticação

```
Login ──▶ POST /auth/login ──▶ 200 { accessToken } + Set-Cookie refresh (httpOnly)
                                 │
Requisição normal ──▶ Authorization: Bearer <access>  ──▶ AutenticadoGuard valida assinatura, iss, aud, exp
                                 │
Access expirou ──▶ POST /auth/refresh (cookie) ──▶ rotação: novo refresh + novo access
                                 │
Reuso de refresh antigo ──▶ detectado ──▶ revoga a família inteira e encerra a sessão
```

**Rotação de refresh token:**
- Cada refresh token pertence a uma **família** (uma sessão de login).
- Ao usar um refresh, ele é marcado como `usado_em` e um novo é emitido na mesma família.
- Se um refresh **já usado** for apresentado, presume-se roubo: a família inteira é revogada e o usuário precisa entrar de novo.

### 5.4 Expiração e revogação

| Regra | Implementação | Fonte |
|---|---|---|
| Sessão expira após **7 dias sem uso** | `sessoes.ultimo_uso_em`, atualizado a cada renovação. Renovação ocorre a cada 10 min com a aba ativa, então "uso" significa atividade real. | RN-03.2 |
| Sessão tem **vida absoluta máxima** | `criada_em + 30 dias`. **Proposta — não estava na especificação** (ver §16). | Segurança |
| Trocar senha encerra **todas** as sessões | Revoga todas as famílias do usuário | UC-13, RN-14.4 |
| "Encerrar em todos os dispositivos" | Mesmo efeito | UC-13 |
| Logout | Revoga a família atual | UC-13 |
| Access token revogado antes de expirar | **Suportado.** `AutenticadoGuard` verifica `sid` no banco em toda requisição, então a revogação é imediata (§5.6). | Custo: uma consulta indexada por requisição. |

### 5.5 Senhas, bloqueio e proteção contra força bruta

- **Hash:** bcryptjs, custo 12 (RN-02.3). Nunca retornado em nenhuma resposta, nem em logs.
- **Política:** mínimo 8 caracteres, letras e números (RN-02.2). Validada no domínio (`SenhaPlana`), não só no Zod.
- **Bloqueio por conta (RN-03.1):** após 10 falhas seguidas, `usuario.bloqueado_ate = agora + 15 min` (**proposta**, §16). Contador zerado em login bem-sucedido.
- **Resposta uniforme (RN-03.3):** login inexistente e senha errada retornam a mesma mensagem e levam o mesmo tempo (hash fictício quando o e-mail não existe), evitando enumeração de contas.
- **Limite por IP:** `express-rate-limit` — login: 20 requisições/15 min por IP; cadastro e recuperação de senha: 5/hora por IP.
- **Confirmação e recuperação:** tokens aleatórios de uso único, guardados como hash SHA-256; validade de 24 h (confirmação) e 30 min (recuperação), conforme RN-02A.2 e RN-14.1.

### 5.6 Guards

**Guard** é uma classe com um único método `verificar(contexto)` que lança `DominioError` ou `AcessoNegadoError`. Quatro tipos:

| Guard | Camada | Pergunta que responde | Falha |
|---|---|---|---|
| `AutenticadoGuard` | Interface | "Quem é você?" Valida JWT, `iss`, `aud`, `exp`, e confirma que a sessão `sid` não foi revogada. | `401` |
| `PapelGuard(papel)` | Interface | "Você tem o papel exigido por esta rota?" | `403` |
| `ContaAtivaGuard` | Interface | "Sua conta está confirmada e não bloqueada?" | `403` |
| `PoliticaAcessoAluno` | **Domínio** | "Você pode ver/alterar os dados deste aluno agora?" (vínculo ativo, ou histórico permitido) | `404` (não revela existência) |

**Por que a política de vínculo fica no domínio e não no guard HTTP:** a regra depende de estado de negócio (vínculo ativo, consentimento, dados do histórico). Se ficasse no guard, qualquer caso de uso novo que esquecesse de chamá-lo estaria desprotegido. Por isso o caso de uso **chama a política explicitamente**, e um teste de arquitetura verifica que todo caso de uso que lê dados de aluno a invoca.

Composição de guards por rota (exemplo):

```ts
router.get(
  "/personal/alunos/:alunoId/questionario",
  AutenticadoGuard.middleware(),
  ContaAtivaGuard.middleware(),
  PapelGuard.middleware(Papel.PERSONAL),
  validar({ params: AlunoIdParamsSchema }),
  questionarioController.obterParaPersonal,   // internamente chama PoliticaAcessoAluno
);
```

### 5.7 Outras medidas de segurança

| Ameaça | Medida |
|---|---|
| Injeção SQL | Prisma com consultas parametrizadas. `$queryRaw` proibido sem revisão. |
| XSS | Front com escape padrão do React. CSP restritiva (`default-src 'self'`). Nenhum `dangerouslySetInnerHTML`. |
| CSRF | Refresh só aceito com cookie `SameSite=Strict` **e** verificação de `Origin` no endpoint `/auth/refresh`. Access token no header, não em cookie, então rotas de API não são alvo de CSRF. |
| Vazamento de dados por IDs | IDs públicos são **UUID v4/v7**, nunca sequenciais (ver §9.4). |
| Mass assignment | Schemas Zod de entrada são **estritos** (`.strict()`); campos não listados geram erro. |
| Exposição de erros | `ManipuladorDeErros` nunca envia stack trace ou mensagem de SQL. Erros internos viram `500` genérico com `requestId`. |
| Cabeçalhos | `helmet` com HSTS, `X-Content-Type-Options`, `Referrer-Policy: no-referrer`. |
| CORS | Lista fechada: só a origem do front. Sem `*`. |
| Dados sensíveis em logs | Pino com redação de `senha`, `senhaHash`, `token`, `cookie`, `authorization`, `descricao` (relatos) e `questionario.*`. |
| Dependências | `npm audit` no CI; Dependabot. |
| Segredos | Variáveis de ambiente validadas na inicialização. Nunca no repositório. |
| Upload de imagens | Assinatura de upload feita pelo back-end (Cloudinary signed upload). Limite de 5 MB e tipos `image/jpeg`, `image/png`, `image/webp` verificados pelo provedor. |

### 5.8 Auditoria (LGPD)

Tabela `auditoria_acessos` registra quando um **personal lê dados sensíveis de um aluno** (questionário, execuções, relatos, observações): quem, quando, qual recurso, IP. Não registra o conteúdo lido. Justificativa: responsabilidade e rastreabilidade (art. 37 da LGPD: registro das operações de tratamento). Retenção: 1 ano.

---

## 6. Autorização: matriz e implementação

### 6.1 Princípio

Negado por padrão. Toda rota declara explicitamente seus guards. Uma rota sem guards é um erro de build (teste de arquitetura lista todas as rotas e reprova as que não têm `AutenticadoGuard` ou marcação `publica()`).

### 6.2 Como a matriz de `use-cases.md` vira código

| Regra da matriz | Implementação |
|---|---|
| ✅ permitido por papel | `PapelGuard` |
| ❌ negado | Ausência de rota ou `PapelGuard` que reprova |
| 🔗 só com vínculo ativo | `PoliticaAcessoAluno` chamada no caso de uso |
| ✅ próprio | Caso de uso filtra pelo `sub` do token (`alunoId = principal.id`) |

### 6.3 Dados que sobrevivem à troca de personal (RN-06.2, RN-08.2, RN-16.3)

- O histórico (`Execucao`, `RelatoDor`, `Questionario`) pertence ao **aluno**, não ao personal.
- Ao criar um vínculo novo, a `PoliticaAcessoAluno` permite ao novo personal:
  - ler **todo o histórico** do aluno: lista de treinos, execuções, relatos de dor, medições e questionário;
  - ler **observações privadas** somente se o consentimento de compartilhamento estiver vigente (RN-08.2).
- Ao encerrar o vínculo, o personal anterior **perde** esse acesso (RN-08.1).

Implementação: a política consulta `Vinculo` (ativo ou encerrado) e o `ConsentimentoDadosSaude` vigente. Não há cópia de dados entre personais.

### 6.4 Desvinculado

- Imediato: `PoliticaAcessoAluno` reprova no próximo request.
- Escritas em andamento (E-10.4, E-12.3): o agregado `Treino` ou `SessaoTreino` é recarregado dentro da transação e a política é reavaliada antes de salvar.

### 6.5 Testes de permissão (obrigatórios)

Tabela em `test/permissoes/matriz.spec.ts`, uma linha por ação da matriz. Exemplo:

| Ator | Ação | Esperado |
|---|---|---|
| Aluno A | Ler treino do aluno B | `404` |
| Personal P (vínculo ativo com A) | Ler questionário de A | `200` |
| Personal P (vínculo encerrado com A) | Ler questionário de A | `404` |
| Personal Q (novo vínculo com A) | Ler lista de treinos do P | `200` |
| Personal Q (novo vínculo com A) | Ler observações privadas de P sem consentimento | `404` |
| Aluno A | Marcar série de ontem | `422` (E-12.4) |

O CI falha se qualquer linha da matriz de `use-cases.md` não tiver um teste correspondente. A verificação é feita por um script que compara o identificador da ação (`[MX-xx]`) com o arquivo de testes.

---

## 7. Comunicação HTTP

### 7.1 Convenções

- **Versão na URL:** `/api/v1/...`.
- **Formato:** JSON em `camelCase`. Datas em ISO 8601 UTC.
- **Erros:** RFC 9457 (Problem Details), `application/problem+json`.
- **Idempotência:** `PUT` para marcações (ID gerado pelo cliente, ver §9.3). `POST` aceita `Idempotency-Key` nos casos de criação de conta e envio de relato.
- **Concorrência:** `ETag` em recursos de treino. Alterações exigem `If-Match`; `412` se o treino mudou (E-12.2).
- **Paginação:** por cursor (`?cursor=&limite=`), limite máximo 100.
- **Cache:** `Cache-Control: no-store` para tudo que é autenticado. Recursos públicos (catálogo de exercícios pré-prontos) com `max-age=3600` e `ETag`.

### 7.2 Endpoints principais

| Método | Caminho | Guards | Caso de uso |
|---|---|---|---|
| POST | `/auth/cadastro/personal` | pública, rate limit | UC-02 |
| POST | `/auth/cadastro/aluno` | pública, rate limit | UC-05 |
| POST | `/auth/confirmar-email` | pública | UC-02-A |
| POST | `/auth/reenviar-confirmacao` | pública, rate limit 5/h | UC-02-A |
| POST | `/auth/login` | pública, rate limit | UC-03, UC-06 |
| POST | `/auth/google` | pública | UC-02, UC-03, UC-05 |
| POST | `/auth/refresh` | cookie + verificação de `Origin` | §5.3 |
| POST | `/auth/logout` | `Autenticado` | UC-13 |
| POST | `/auth/esqueci-senha` | pública, rate limit | UC-14 |
| POST | `/auth/redefinir-senha` | pública (token) | UC-14 |
| GET | `/conta/exportar` | `Autenticado`, `ContaAtiva` | §13 (LGPD) |
| DELETE | `/conta` | `Autenticado`, `ContaAtiva` (+ senha no corpo) | UC-15 |
| GET | `/personal/codigo-vinculo` | `Papel(PERSONAL)`, `ContaAtiva` | UC-04 |
| POST | `/personal/codigo-vinculo/regenerar` | `Papel(PERSONAL)`, `ContaAtiva` | UC-04 |
| POST | `/aluno/vinculo` | `Papel(ALUNO)`, `ContaAtiva` | UC-05, UC-06 |
| GET | `/personal/alunos` | `Papel(PERSONAL)`, `ContaAtiva` | UC-08 |
| DELETE | `/personal/alunos/:alunoId/vinculo` | `Papel(PERSONAL)`, `ContaAtiva`, `PoliticaAcessoAluno` | UC-08 |
| GET / PUT | `/aluno/questionario` | `Papel(ALUNO)`, `ContaAtiva` | UC-07 |
| GET | `/personal/alunos/:alunoId/questionario` | `Papel(PERSONAL)`, `ContaAtiva`, `PoliticaAcessoAluno` | UC-09 |
| POST | `/personal/alunos/:alunoId/treinos` | `Papel(PERSONAL)`, `PoliticaAcessoAluno` | UC-10 |
| PUT | `/personal/treinos/:treinoId` | `Papel(PERSONAL)`, `PoliticaAcessoAluno`, `If-Match` | UC-10 |
| POST | `/personal/treinos/:treinoId/publicar` | `Papel(PERSONAL)`, `PoliticaAcessoAluno` | UC-10 |
| GET | `/aluno/treino/vigente` | `Papel(ALUNO)`, `ContaAtiva` | UC-11 |
| PUT | `/aluno/sessoes/:data/series/:serieId` | `Papel(ALUNO)`, `ContaAtiva` | UC-12 |
| POST | `/aluno/relatos-dor` | `Papel(ALUNO)`, `ContaAtiva` | UC-16 |
| GET | `/personal/alertas-dor` | `Papel(PERSONAL)`, `ContaAtiva` | UC-16 |
| GET | `/exercicios` | `Autenticado` | UC-10 (biblioteca) |
| POST | `/personal/exercicios` | `Papel(PERSONAL)` | UC-18 |
| PUT / DELETE | `/personal/exercicios/:id` | `Papel(PERSONAL)`, dono do exercício | UC-18 |
| POST | `/conta/senha` | `Autenticado`, `ContaAtiva` | UC-13, UC-17 (alterar senha; revoga todas as sessões, RN-14.4) |
| POST | `/conta/email` | `Autenticado`, `ContaAtiva` (+ senha) | UC-17 (envia confirmação ao novo e-mail) |
| POST | `/conta/email/confirmar` | token de ação | UC-17 |
| PATCH | `/conta/nome` | `Autenticado`, `ContaAtiva` | UC-17 |
| POST | `/aluno/trocar-personal` | `Papel(ALUNO)`, `ContaAtiva` (+ novo código) | UC-06, UC-17 |
| POST / PUT | `/aluno/consentimento` | `Papel(ALUNO)`, `ContaAtiva` | RN-07.2, RN-08.2 (conceder ou revogar) |
| GET / POST | `/aluno/medicoes` | `Papel(ALUNO)`, `ContaAtiva` | UC-21 (idempotente por `uuid`) |
| GET | `/aluno/progresso` | `Papel(ALUNO)`, `ContaAtiva` | UC-21 (medidas e aderência) |
| POST | `/aluno/sessoes/:data/iniciar` | `Papel(ALUNO)`, `ContaAtiva` | UC-12 (RN-12.8) |
| GET | `/personal/alunos/:alunoId/medicoes` | `Papel(PERSONAL)`, `PoliticaAcessoAluno` | UC-09 (somente leitura) |
| GET | `/personal/relatorios/aderencia` | `Papel(PERSONAL)`, `ContaAtiva` | UC-20 |
| GET / POST | `/personal/modelos` | `Papel(PERSONAL)`, `ContaAtiva` | UC-19 |
| PUT | `/personal/comentarios/:id/resposta` | `Papel(PERSONAL)`, `PoliticaAcessoAluno` | UC-22 |
| GET | `/saude` | pública | Operação (§10) |
| POST | `/internos/processar-eventos` | token de serviço | Operação (§8.4) |

### 7.3 Formato de erro

```json
{
  "type": "https://elofit.app/erros/vinculo-encerrado",
  "title": "Vínculo encerrado",
  "status": 404,
  "code": "VINCULO.ENCERRADO",
  "detail": "Este treino não está mais disponível.",
  "instance": "/api/v1/aluno/treino/vigente",
  "requestId": "01J..."
}
```

Mensagens em português, em `detail`, para exibição direta ao usuário. O `code` é estável e usado pelo front para escolher a tela.

### 7.4 Mapeamento de erros dos casos de uso

Todo erro `E-xx.y` de `use-cases.md` vira um código estável:

| Erro (use-cases) | Código | HTTP |
|---|---|---|
| E-02.1 e-mail já cadastrado | `IDENTIDADE.EMAIL_EM_USO` | 409 |
| E-03.1 credenciais inválidas | `IDENTIDADE.CREDENCIAIS_INVALIDAS` | 401 |
| E-03.2 conta bloqueada | `IDENTIDADE.CONTA_BLOQUEADA` (com `retryAfter`) | 423 |
| E-05.1 código inexistente | `VINCULO.CODIGO_INVALIDO` | 422 |
| E-05.2 código revogado | `VINCULO.CODIGO_REVOGADO` | 422 |
| E-06.3 já vinculado ao mesmo personal | `VINCULO.JA_VINCULADO` | 409 |
| E-07.2 valor fora da faixa | `ANAMNESE.VALOR_FORA_DA_FAIXA` | 422 |
| E-07.4 consentimento não marcado | `ANAMNESE.CONSENTIMENTO_NECESSARIO` | 422 |
| E-10.1 publicar sem exercícios | `TREINAMENTO.SEM_EXERCICIOS` | 422 |
| E-10.4 aluno desvinculado | `VINCULO.ENCERRADO` | 404 |
| E-12.2 treino alterado | `TREINAMENTO.VERSAO_DIVERGENTE` | 412 |
| E-12.4 dia diferente do atual | `EXECUCAO.DIA_NAO_PERMITIDO` | 422 |
| E-14.2 senha igual à anterior | `IDENTIDADE.SENHA_REPETIDA` | 422 |

Os demais erros seguem o mesmo padrão. A tabela completa é mantida junto ao código, em `compartilhado/erros/catalogo.ts`.

---

## 8. Eventos, outbox e notificações

### 8.1 Por que outbox

Gravar no banco e enviar e-mail na mesma operação cria inconsistência: se o e-mail falhar após o commit, o evento se perde; se enviar antes e o commit falhar, o e-mail sai sem o dado. O **padrão outbox** resolve isso:

1. O caso de uso grava o agregado **e** uma linha em `outbox_eventos` na **mesma transação**.
2. Um processador independente lê as linhas pendentes, entrega o evento e marca como processado.
3. Falhas são reprocessadas. Entrega é **pelo menos uma vez**, então os manipuladores são **idempotentes**.

### 8.2 Tabela `outbox_eventos`

| Campo | Uso |
|---|---|
| `id` | BIGINT UNSIGNED (ordem de criação); `uuid` BINARY(16) público |
| `tipo` | Ex.: `RelatoDorRegistrado` |
| `payload` | JSON mínimo (IDs e dados necessários; nunca o texto do relato) |
| `criado_em` | |
| `processado_em` | Nulo = pendente |
| `tentativas`, `ultimo_erro` | Para diagnóstico e backoff |

Índice em `(processado_em, criado_em)` para leitura de pendentes.

### 8.3 Eventos e manipuladores

| Evento | Manipulador (contexto `notificacao`) | Canal |
|---|---|---|
| `CadastroCriado` | `EnviarConfirmacaoEmail` | E-mail |
| `SenhaRedefinicaoSolicitada` | `EnviarRecuperacaoSenha` | E-mail |
| `TreinoPublicado` | `AvisarNovoTreino` (aluno) | E-mail |
| `QuestionarioSalvo` | `AvisarQuestionarioRespondido` (personal) | E-mail |
| `RelatoDorRegistrado` | `AvisarRelatoDor` (personal) | E-mail; painel usa a consulta, não o evento |
| `TreinoDevolvidoAoAnterior` | `AvisarPrazoVencido` (personal) | E-mail |

**Relato de dor:** o e-mail contém o aviso de que há um relato, com link para o painel. O texto do relato **não** vai no e-mail, por ser dado de saúde (LGPD). O personal lê o conteúdo logado.

### 8.4 Quem processa a outbox

- Disparado por uma requisição externa agendada a cada 1 minuto (ver §10), que chama `POST /internos/processar-eventos` protegido por token de serviço.
- O processamento usa `SELECT ... FOR UPDATE SKIP LOCKED` (MySQL 8) para que duas execuções simultâneas não processem o mesmo evento.
- Lote de 50 eventos por execução.

### 8.5 Expiração de treino e prazo de alerta (sem cron)

- **Treino devolvido ao anterior (RN-10.9):** a consulta de treino vigente detecta o prazo vencido e grava o evento `TreinoDevolvidoAoAnterior` na mesma transação da leitura. A chave `prazo-vencido:treino:{uuid}` em `avisos_enviados` evita duplicidade (data-modeling §7.2).
- **Prazo de 5 horas (RN-16.2):** não é ação automática. O painel calcula `agora - criado_em` e destaca alertas acima de 5 h sem resposta.

---

## 9. Persistência e performance

### 9.1 Unidade de trabalho

- Cada caso de uso de **escrita** roda numa transação (`UnidadeDeTrabalhoPrisma.executar`).
- Dentro dela: carregar agregados, chamar métodos de domínio, salvar, gravar eventos na outbox.
- Leituras não usam transação de escrita.

### 9.2 CQRS leve

- **Escrita:** usa **repositórios de agregado**, que carregam o objeto completo e garantem invariantes.
- **Leitura:** usa **consultas dedicadas** (`ConsultaTreinoPrisma`, `ConsultaAlunosPersonalPrisma`) que retornam DTOs de leitura com `select` específico. Nunca carregam agregado só para exibir.
- Exemplo: a lista de alunos do personal é uma única consulta com `JOIN` em vínculos ativos, questionários e treinos. Não há N+1.

### 9.3 Marcações offline e idempotência

- O **cliente gera o UUID** de cada marcação de série e o envia com `PUT /aluno/sessoes/:data/series/:serieId`.
- `PUT` é idempotente: reenviar a mesma marcação não duplica nada.
- A fila offline (§12) pode reenviar sem risco.

### 9.4 Chaves: interna e pública

| Uso | Tipo | Motivo |
|---|---|---|
| Chave primária no banco | `BIGINT UNSIGNED AUTO_INCREMENT` | Joins mais rápidos e índices menores |
| Identificador na API | `UUID` (v7, ordenável por tempo) | Não revela volume nem permite enumeração |

Mapeamento feito no repositório. Detalhes em `data-modeling.md`.

### 9.5 Índices planejados (resumo)

| Tabela | Índice | Consulta que atende |
|---|---|---|
| `vinculos` | `(personal_id, encerrado_em)` | Lista de alunos ativos do personal |
| `vinculos` | único `(aluno_ativo_id)` gerado | Um vínculo ativo por aluno (RN-05.2) |
| `sessoes` | `(usuario_id, revogada_em)` | Revogar todas as sessões |
| `sessoes` | `(ultimo_uso_em)` | Limpeza de sessões inativas |
| `planos_treino` | `(aluno_id, status, tipo, valido_de)` | Treino vigente |
| `series_executadas` | `(aluno_id, data)` | Treino do dia |
| `relatos_dor` | `(personal_id, status, criado_em)` | Painel de alertas |
| `outbox_eventos` | `(processado_em, criado_em)` | Processador |
| `auditoria_acessos` | `(personal_usuario_id, criado_em)` | Auditoria |

### 9.6 Pool e recursos (plano gratuito)

- Pool de conexões Prisma: `connection_limit=5`. MySQL gratuito costuma limitar conexões simultâneas.
- Timeouts: conexão 5 s, query 10 s. Acima disso, `503` com `Retry-After`.
- Compressão `gzip` para respostas acima de 1 KB.
- Consultas de catálogo cacheadas em memória por 5 min (pouca mudança, muitas leituras).

### 9.7 Metas de desempenho

| Operação | Meta p95 (sem cold start) |
|---|---|
| Leitura de treino vigente | < 150 ms |
| Marcação de série | < 200 ms |
| Lista de alunos do personal | < 300 ms |
| Login | < 500 ms (dominado pelo bcrypt, de propósito) |

Medidas com log de duração por requisição (pino). Revisão de consultas lentas com `EXPLAIN` antes de cada release.

---

## 10. Operação, configuração e observabilidade

### 10.1 Configuração

- Todas as variáveis validadas com Zod em `configuracao/env.ts`. Se faltar alguma, o processo **não sobe**.
- Variáveis mínimas: `DATABASE_URL`, `JWT_CHAVES` (lista com `kid`), `JWT_CHAVE_ATIVA`, `ORIGEM_FRONT`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`, `CLOUDINARY_*`, `TOKEN_SERVICO_INTERNO`, `NODE_ENV`.
- Nenhum segredo no repositório. `.env.example` com nomes e descrições, sem valores.

### 10.2 Hospedagem

| Componente | Serviço | Observação |
|---|---|---|
| Front | Vercel | |
| API | Render (web service) | Hiberna após 15 min sem tráfego; primeira requisição leva ~1 min. |
| Banco | MySQL 8 (provedor a definir, §16) | Dev: Docker local. |
| Cron externo | cron-job.org (gratuito) | Chama `/saude` e `/internos/processar-eventos` a cada minuto. Mantém o Render acordado e drena a outbox. |

Em 750 horas gratuitas/mês, um serviço ligado 24 horas usa cerca de 744 horas. Monitorar o consumo.

### 10.3 Observabilidade

- **Logs estruturados (pino)** com `requestId` em todas as linhas, propagado no cabeçalho `X-Request-Id`.
- **Redação** de campos sensíveis (§5.7).
- **Health:** `/saude` (processo vivo) e `/saude/pronto` (banco acessível).
- **Métricas mínimas:** contagem de requisições por rota e status, duração p95, eventos pendentes na outbox, falhas de login.
- **Alertas simples:** taxa de `5xx` acima de 1% em 5 min; outbox com mais de 100 pendentes.

### 10.4 Deploy

- Migrações Prisma executadas antes do start (`prisma migrate deploy`). Migrações são **somente para frente**; reversões são novas migrações.
- Pipeline (GitHub Actions): lint → testes unitários → testes de integração (MySQL em container) → testes de permissão → build → deploy.
- Versão da API no cabeçalho `X-Versao-Api`.

---

## 11. Qualidade e manutenibilidade

### 11.1 Estratégia de testes

| Nível | Ferramenta | O que cobre | Meta |
|---|---|---|---|
| Unidade (domínio) | Vitest | Invariantes, objetos de valor, eventos. Sem mocks de infra. | Toda regra RN tem pelo menos um teste |
| Unidade (aplicação) | Vitest + repositórios em memória | Casos de uso e fluxos de erro E-xx | Todo caso de uso |
| Integração | Vitest + MySQL em Docker | Repositórios Prisma, índices, transações, `SKIP LOCKED` | Repositórios principais |
| Permissões | Vitest | Matriz de `use-cases.md` §3 | 100% das linhas |
| Arquitetura | `eslint-plugin-boundaries` + teste de rotas | Fronteiras de camada; toda rota tem guard | Bloqueante no CI |
| E2E | Supertest | Fluxos completos: cadastro → vínculo → questionário → treino → marcação | Os fluxos principais |

### 11.2 Práticas de código

- **TypeScript em modo estrito** (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
- **Imutabilidade:** objetos de valor e DTOs com `readonly`. Agregados expõem apenas leitura de estado e métodos de comando.
- **Sem `any`** (regra de lint). Sem `null` como retorno de busca: usar exceção de domínio ou `undefined` tipado.
- **Injeção por construtor.** Nenhum `new` de repositório ou adaptador fora do `composicao/`.
- **Um caso de uso = uma classe com um método `executar`.** Facilita teste e leitura.
- **Sem lógica em controllers:** controller só traduz HTTP ↔ comando/DTO.
- **Erros tipados:** `DominioError` (400–422), `AplicacaoError`, `InfraError`. Nunca `throw "string"`.

### 11.3 Documentação viva

- **ADRs** em `specs/adr/` (formato: contexto, decisão, consequências). Decisões iniciais registradas em §14: ADR-001 a ADR-008.
- **OpenAPI** gerado a partir dos schemas Zod (`zod-to-openapi`), publicado em `/api/v1/docs` apenas em ambiente de desenvolvimento.
- **Linguagem ubíqua:** glossário em `specs/glossario.md`, com os termos dos casos de uso e seus equivalentes no código.

### 11.4 Versionamento de dependências

- Versões fixadas em `package-lock.json`.
- Atualizações mensais, com revisão de changelog. Atualizações de segurança imediatas.

---

## 12. Front-end (resumo)

| Tema | Decisão |
|---|---|
| Estado de servidor | TanStack Query. Refetch ao focar a aba e a cada 30 s nas telas de treino e painel. |
| Estado de tela | `useState` / contexto apenas para sessão e preferências. |
| Access token | Memória. Ao carregar a página, chama `/auth/refresh` para obter um novo se o cookie existir. |
| Requisições | Cliente HTTP único que anexa o `Authorization`, trata `401` com uma única tentativa de refresh e enfileira as demais. |
| Fila offline (E-12.1) | IndexedDB com marcações pendentes. Reenvio ao voltar a conexão (`online`) e ao focar a aba. Sem service worker (sem PWA). |
| Formulários | React Hook Form + os mesmos schemas Zod da API, importados de `compartilhado/` ou duplicados por contrato gerado. |
| Erros | Mapeados por `code` do Problem Details para mensagens em pt-BR. |
| Roteamento de rotas protegidas | Guard de rota no front só melhora a experiência. A segurança está na API. |

---

## 13. LGPD: exportação e exclusão

- **Exportação (`GET /conta/exportar`):** job síncrono para contas pequenas (JSON com dados do próprio usuário: cadastro, questionário, medições, treinos, execuções e relatos de dor, conforme UC-17). Resposta com `Content-Disposition: attachment`. Limite de 1 exportação a cada 24 h.
- **Exclusão (`DELETE /conta`):**
  1. Confirmação com senha (E-15.1).
  2. Encerra vínculos ativos (`VinculoEncerrado`, motivo `CONTA_EXCLUIDA`).
  3. Marca `exclusao_solicitada_em`; sessões são revogadas imediatamente.
  4. Após 30 dias (RN-15.3), a purga apaga ou anonimiza os dados conforme a tabela de data-modeling §8. Ela roda como tarefa interna disparada pelo cron externo, no mesmo endpoint de serviço do processador de outbox (`POST /internos/processar-eventos`, com a tarefa `purgar-contas`). Não é um evento de outbox, porque é uma varredura por data, não uma reação a um fato.
- **Registros de auditoria** de acesso de personal são mantidos por 1 ano, mesmo após a exclusão da conta do aluno, e anonimizados (IDs mantidos, nomes removidos).
- **Cópias de segurança:** a purga deve valer também para backups, com prazo de expiração de backups documentado. Se o provedor não permitir, documentar o prazo máximo de retenção nos termos.

---

## 14. Decisões de arquitetura (resumo para ADRs)

| # | Decisão | Alternativa descartada | Motivo |
|---|---|---|---|
| ADR-001 | Monólito modular com DDD | Microsserviços | Escala pequena, custo operacional, time reduzido |
| ADR-002 | MySQL 8 + Prisma | PostgreSQL + RLS (Supabase) | Escolha do time; RLS não existe no MySQL, então a autorização fica no back-end (§5.6, §6) |
| ADR-003 | JWT de acesso (10 min) + refresh rotativo no banco | Sessão opaca só no banco | Acesso sem consulta a cada request; revogação real pelo refresh |
| ADR-004 | Outbox transacional | Envio direto de e-mail no caso de uso | Consistência entre banco e e-mail sem infraestrutura de mensageria |
| ADR-005 | Polling a cada 30 s | WebSocket / SSE | Volume baixo; hospedagem gratuita tem limites para conexões persistentes |
| ADR-006 | Política de vínculo no domínio | Guard HTTP | Regra depende de estado de negócio; esquecer de chamar é erro de código, não de rota |
| ADR-007 | Chave interna BIGINT + UUID público | Só UUID como PK | Performance de índice e segurança de identificador |
| ADR-008 | Sem PWA e sem push | PWA com service worker | Escopo web definido pelo dono do produto |

---

## 15. Ordem de implementação

1. **Fundação:** configuração validada, `app.ts`, logger, erros, guards base, Prisma e migração inicial, pipeline de CI com `eslint-plugin-boundaries`.
2. **Identidade:** cadastro, confirmação, login, refresh rotativo, logout, troca e recuperação de senha. Testes de segurança (reuso de refresh, bloqueio, enumeração).
3. **Vínculo:** código, vínculo, troca e desvinculação. Primeiro conjunto da matriz de permissões.
4. **Anamnese:** questionário e consentimentos.
5. **Treinamento:** biblioteca, treino, publicação, versionamento com `ETag`.
6. **Execução:** marcações idempotentes, relatos de dor, painel de alertas.
7. **Notificação:** outbox, processador, templates de e-mail.
8. **LGPD:** exportação, exclusão, auditoria.
9. **Deploy e operação:** Vercel, Render, cron externo, métricas e alertas.

---

## 16. Pontos que dependem de validação

| # | Item | Proposta deste documento | Fonte da dúvida |
|---|---|---|---|
| V1 | Vida absoluta da sessão | 30 dias, além do limite de 7 dias sem uso | Não está na especificação |
| V2 | Duração do bloqueio por tentativas | 15 minutos | RN-03.1 diz "temporariamente" sem tempo |
| V3 | Consentimento | **Resolvido:** uma única caixa obrigatória, `DADOS_SAUDE_E_COMPARTILHAMENTO` (decisão do dono do produto; RN-07.2, RN-08.2; data-modeling §4.5). Revogável em "Meu perfil". | Resolvido |
| V4 | Fuso horário de "dia atual" | `America/Sao_Paulo`, virada às 00h | Resolvido: fuso de Brasília (decisão do dono do produto) |
| V5 | Relato de dor "atendido" | Status muda para "atendido" quando o personal publica treino novo para o aluno, ou manualmente | RN-16.2 define prazo, mas não o que encerra o alerta |
| V6 | Auditoria de acesso de personal | Incluída (§5.8) por exigência de rastreabilidade de dados de saúde | Recomendação técnica, não estava na especificação |
| V7 | Provedor de MySQL em produção | A definir | Plano gratuito de MySQL mudou em 2026 (Aiven) |
| V8 | Retenção de auditoria (1 ano) e exportação (1 por 24 h) | Valores propostos | Recomendação técnica |
