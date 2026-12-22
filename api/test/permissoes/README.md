# Testes de permissão

Esta pasta recebe os testes da matriz de permissões (`specs/use-cases.md` §3), exigida pela definição de pronto de cada fase (`specs/roadmap-v1.md` §2, item 3).

- Cada linha da matriz que a fase afeta ganha pelo menos um teste aqui.
- O script `npm run test:permissoes` roda só esta pasta e passa quando não há testes ainda (Fase 0).
- A partir da Fase 1, o CI exige testes para as linhas já implementadas.
