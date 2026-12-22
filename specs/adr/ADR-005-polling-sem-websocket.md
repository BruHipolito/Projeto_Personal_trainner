# ADR-005 — Polling a cada 30 s em vez de WebSocket ou SSE

- **Status:** aceita
- **Fonte:** [architecture.md](../architecture.md) §0, §12 e §14

## Contexto
O volume de usuários simultâneos é baixo, e a hospedagem gratuita (Render) tem limites para conexões persistentes.

## Decisão
As telas de treino e o painel atualizam por polling a cada 30 s, além de refetch ao focar a aba.

## Alternativas descartadas
WebSocket e Server-Sent Events.

## Consequências
- Sem infraestrutura de conexão persistente.
- Atualizações podem demorar até 30 s. Isso é aceito, porque a alteração do treino pelo personal já é exibida quando o aluno recarrega ou na próxima consulta.
