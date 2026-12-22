# ADR-003 — JWT de acesso curto com refresh token rotativo no banco

- **Status:** aceita
- **Fonte:** [architecture.md](../architecture.md) §5

## Contexto
É preciso autenticar cada requisição sem consultar o banco a cada uma, e também permitir revogação real de sessões (troca de senha, logout, reuso de token).

## Decisão
- Access token JWT de 10 minutos, em memória no front.
- Refresh token opaco de 256 bits, em cookie `httpOnly`, guardado como hash no banco, com rotação a cada uso e detecção de reuso.

## Alternativa descartada
Sessão opaca guardada só no banco. Exigiria consulta a cada requisição.

## Consequências
- Revogação real pelo refresh token.
- A revogação é imediata, porque o guard confere `sid` no banco a cada requisição (architecture §5.6). Custo: uma consulta indexada por requisição.
