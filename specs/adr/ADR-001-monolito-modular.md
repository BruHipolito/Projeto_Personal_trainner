# ADR-001 — Monólito modular com DDD

- **Status:** aceita
- **Fonte:** [architecture.md](../architecture.md) §1 e §14

## Contexto
O sistema tem cerca de 120 usuários previstos, uma equipe pequena e hospedagem gratuita.

## Decisão
Monólito modular, com um módulo por contexto delimitado (Identidade, Vínculo, Anamnese, Treinamento, Execução, Notificação). A fronteira entre módulos é verificada por regras de importação.

## Alternativa descartada
Microsserviços. Trariam custo de rede, deploy e observabilidade distribuída sem ganho real na escala atual.

## Consequências
- Deploy único e menor custo operacional.
- Um contexto pode ser extraído no futuro, porque as fronteiras já são explícitas.
