# ADR-004 — Outbox transacional para eventos e e-mails

- **Status:** aceita
- **Fonte:** [architecture.md](../architecture.md) §8

## Contexto
Gravar no banco e enviar e-mail na mesma operação pode deixar os dois inconsistentes: se o e-mail sai e o commit falha, ou se o commit ocorre e o envio falha.

## Decisão
O caso de uso grava o agregado e uma linha em `outbox_eventos` na mesma transação. Um processador, disparado por cron externo a cada minuto, lê os pendentes com `FOR UPDATE SKIP LOCKED` e entrega os e-mails. A entrega é pelo menos uma vez, então os manipuladores são idempotentes.

## Alternativa descartada
Envio direto de e-mail dentro do caso de uso.

## Consequências
- Consistência entre banco e e-mail sem fila de mensageria.
- Deduplicação de avisos pela tabela `avisos_enviados` (data-modeling §7.2).
