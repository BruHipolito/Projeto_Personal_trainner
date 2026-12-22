# Glossário — EloFit

Termos do negócio e seus equivalentes no código. Usados em [use-cases.md](use-cases.md), [data-modeling.md](data-modeling.md) e [architecture.md](architecture.md).

| Termo (negócio) | Significado | No código / modelo |
|---|---|---|
| Personal (trainer) | Profissional autônomo que monta treinos | `personais`, `Personal` |
| Aluno | Praticante de academia vinculado a um personal por vez | `usuarios` com `papel = ALUNO` |
| Código de vínculo | Código único do personal, usado por seus alunos no primeiro acesso | `codigos_vinculo`, `CodigoVinculo` |
| Vínculo | Relação ativa ou encerrada entre personal e aluno | `vinculos`, `Vinculo` |
| Questionário (ficha) | Dados do aluno para montar o treino | `questionarios`, `Questionario` |
| Consentimento | Autorização do aluno para tratar dados de saúde e compartilhar com o personal | `consentimentos`, `ConsentimentoDadosSaude` |
| Treino | Plano semanal por dia da semana, com vigência | `planos_treino`, `Treino` |
| Dia de treino | Um treino de um dia da semana dentro do plano | `planos_dias`, `DiaTreino` |
| Item de treino | Exercício dentro de um dia, com séries, repetições e carga | `plano_itens`, `ItemTreino` |
| Treino padrão | Treino normal do aluno | `planos_treino.tipo = PADRAO` |
| Treino alternativo | Versão de treino para lesão, dor, restrição ou problema de saúde | `planos_treino.tipo = ALTERNATIVO` |
| Modelo de treino | Treino reutilizável do personal, nunca visível ao aluno | `planos_treino.tipo = MODELO` |
| Vigência | Período em que um treino publicado vale para o aluno | `planos_treino.valido_de`, `valido_ate` |
| Treino vencido | Plano cuja vigência terminou (`valido_ate` anterior à data de hoje) | Regra da RN-10.9 |
| Exercício | Item da biblioteca (pré-pronto ou criado pelo personal) | `exercicios`, `Exercicio` |
| Série executada (marcação) | Série marcada pelo aluno durante o treino | `series_executadas` |
| Sessão de treino | Início e fim do treino do aluno em um dia | `sessoes_treino`, `SessaoTreino` |
| Relato de dor | Registro de dor ou lesão feito pelo aluno, enviado ao personal | `relatos_dor`, `RelatoDor` |
| Alerta de dor | Aviso ao personal sobre um relato aberto | `relatos_dor.status = ABERTO` |
| Medição | Registro histórico de peso ou medida corporal | `medicoes` |
| Observação privada | Anotação do personal sobre o aluno, visível com consentimento | `observacoes_privadas` |
| Aderência | Proporção de treinos ou séries concluídas sobre as planejadas | Calculada sob demanda (data-modeling §6.6, §9.3) |
| Outbox | Tabela de eventos gravada na mesma transação do caso de uso | `outbox_eventos` |
| Revogação | Encerramento de uma sessão de login | `sessoes.revogada_em` |
