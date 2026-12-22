# ADR-007 — Chave interna BIGINT e identificador público UUID

- **Status:** aceita
- **Fonte:** [architecture.md](../architecture.md) §9.4; [data-modeling.md](../data-modeling.md) §0

## Contexto
Chaves numéricas sequenciais tornam índices maiores e mais rápidos, mas expõem volume e permitem enumeração de recursos na API.

## Decisão
- Chave primária interna: `BIGINT UNSIGNED AUTO_INCREMENT`.
- Identificador exposto na API: UUID v7, coluna `uuid BINARY(16)` com `UNIQUE`.

## Alternativa descartada
Usar só UUID como chave primária.

## Consequências
- Joins e índices menores.
- Mapeamento entre `id` e `uuid` feito no repositório.
