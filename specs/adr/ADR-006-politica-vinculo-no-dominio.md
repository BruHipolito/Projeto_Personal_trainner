# ADR-006 — Política de vínculo no domínio, não no guard HTTP

- **Status:** aceita
- **Fonte:** [architecture.md](../architecture.md) §5.6 e §6

## Contexto
A regra de acesso do personal aos dados do aluno depende de estado de negócio: vínculo ativo, histórico permitido e consentimento vigente.

## Decisão
A `PoliticaAcessoAluno` fica no domínio e é chamada explicitamente pelo caso de uso. Um teste de arquitetura verifica que todo caso de uso que lê dados de aluno a invoca.

## Alternativa descartada
Guard HTTP. Um caso de uso novo poderia esquecer de chamá-lo sem que nada falhasse.

## Consequências
- Esquecer a política é erro de código, detectado por teste.
- Os guards HTTP cuidam apenas de autenticação, papel e conta confirmada.
