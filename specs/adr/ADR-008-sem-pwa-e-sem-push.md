# ADR-008 — Sem PWA e sem notificação push

- **Status:** aceita
- **Fonte:** [architecture.md](../architecture.md) §12 e §14; [use-cases.md](../use-cases.md) §6

## Contexto
O escopo web foi definido pelo dono do produto. As notificações devem chegar por e-mail.

## Decisão
Aplicação web sem service worker e sem push. Todas as notificações são e-mail. A fila offline de marcações fica em IndexedDB, enquanto a página está aberta.

## Alternativa descartada
PWA com service worker e push.

## Consequências
- Sem funcionamento offline com a página fechada (use-cases §5).
- Sem infraestrutura de push.
