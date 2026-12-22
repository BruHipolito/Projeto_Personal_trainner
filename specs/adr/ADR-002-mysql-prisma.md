# ADR-002 — MySQL 8 com Prisma

- **Status:** aceita
- **Fonte:** [architecture.md](../architecture.md) §14; [data-modeling.md](../data-modeling.md) §0

## Contexto
A escolha do banco é do time. A plataforma não tem recurso de Row Level Security (RLS) disponível no MySQL.

## Decisão
MySQL 8 (InnoDB, `utf8mb4`), acessado via Prisma.

## Alternativa descartada
PostgreSQL com RLS (Supabase). Com MySQL, a autorização fica inteiramente no back-end (§5.6 e §6 da arquitetura).

## Consequências
- Autorização implementada em código (guards e políticas de domínio), não no banco.
- Colunas geradas com `UNIQUE` substituem índices únicos parciais (ver data-modeling §11).
