-- =============================================================================
-- EloFit — restrições que o Prisma não expressa (MySQL 8.0.16+ para CHECK).
-- Fonte: specs/data-modeling.md §11.
--
-- Como aplicar: depois de `prisma migrate dev --create-only`, copie este SQL
-- para o arquivo `migration.sql` da nova migração, antes de aplicá-la. Assim o
-- Prisma mantém o histórico e estas restrições entram na mesma migração.
-- Se a migração for recriada, reaplicar este arquivo.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- CHECKs de faixa e de domínio
-- -----------------------------------------------------------------------------

-- questionarios (RN-07, E-07.2)
ALTER TABLE questionarios
  ADD CONSTRAINT ck_questionario_peso   CHECK (peso_kg BETWEEN 20.0 AND 300.0),
  ADD CONSTRAINT ck_questionario_altura CHECK (altura_cm BETWEEN 100 AND 250),
  ADD CONSTRAINT ck_questionario_dias   CHECK (dias_por_semana BETWEEN 1 AND 7),
  ADD CONSTRAINT ck_questionario_tempo  CHECK (tempo_por_treino_min IN (30, 45, 60, 90));

-- planos_dias (RN-10.5: 0 = domingo ... 6 = sábado; RN-10.11: duração 5 a 240 min, V-DM-18)
ALTER TABLE planos_dias
  ADD CONSTRAINT ck_plano_dia_semana CHECK (dia_semana BETWEEN 0 AND 6),
  ADD CONSTRAINT ck_plano_dia_duracao CHECK (duracao_min IS NULL OR duracao_min BETWEEN 5 AND 240);

-- medicoes (UC-21; faixas propostas, V-DM-17)
ALTER TABLE medicoes
  ADD CONSTRAINT ck_medicao_valor CHECK (
    (tipo = 'PESO' AND valor BETWEEN 20.0 AND 300.0) OR
    (tipo <> 'PESO' AND valor BETWEEN 20.0 AND 250.0)
  );

-- plano_itens (RN-10.2)
ALTER TABLE plano_itens
  ADD CONSTRAINT ck_item_series CHECK (series >= 1),
  ADD CONSTRAINT ck_item_carga  CHECK (carga_kg IS NULL OR carga_kg > 0),
  ADD CONSTRAINT ck_item_reps_ou_tempo CHECK ((repeticoes IS NULL) <> (tempo_segundos IS NULL));

-- series_executadas
ALTER TABLE series_executadas
  ADD CONSTRAINT ck_serie_numero CHECK (numero_serie >= 1),
  ADD CONSTRAINT ck_serie_carga  CHECK (carga_realizada_kg IS NULL OR carga_realizada_kg > 0);

-- relatos_dor (RN-16, escala 0 a 10)
ALTER TABLE relatos_dor
  ADD CONSTRAINT ck_relato_intensidade CHECK (intensidade BETWEEN 0 AND 10);

-- -----------------------------------------------------------------------------
-- Unicidade de ativos/vigentes: tabelas auxiliares com chave primária ou UNIQUE
-- (codigos_vinculo_ativos, vinculos_ativos, consentimentos_vigentes), definidas em
-- schema.prisma e criadas pela migração 20261223000000_ativos_em_tabelas_auxiliares.
-- Não há colunas geradas: o MySQL 8 não permite FK com CASCADE sobre coluna base de
-- coluna gerada (ERROR 1215), e o Prisma não modela essas colunas.
