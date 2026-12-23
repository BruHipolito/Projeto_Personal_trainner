-- Substitui as colunas geradas com índice único (migração 20261222000000_inicial,
-- trecho de constraints.sql) por tabelas auxiliares com chave primária ou UNIQUE.
--
-- Motivo: colunas geradas STORED não podem ter FK com CASCADE na coluna base
-- (MySQL 8, ERROR 1215), e o Prisma não modela colunas geradas nem os índices
-- únicos delas, o que faz o `prisma migrate diff` reportar divergência permanente.
--
-- Cada linha das tabelas *_ativos/*_vigentes existe só enquanto o registro está ativo.
-- Desativar = apagar a linha, na mesma transação que preenche revogado_em/encerrado_em.

-- 1) Alvos das FKs compostas: garantem que o registro ativo pertence ao mesmo dono.
CREATE UNIQUE INDEX `codigos_vinculo_personal_id_id_key` ON `codigos_vinculo`(`personal_id`, `id`);
CREATE UNIQUE INDEX `vinculos_aluno_id_id_key` ON `vinculos`(`aluno_id`, `id`);
CREATE UNIQUE INDEX `consentimentos_aluno_id_id_key` ON `consentimentos`(`aluno_id`, `id`);

-- 2) Tabelas auxiliares.
-- CreateTable
CREATE TABLE `codigos_vinculo_ativos` (
    `personal_id` BIGINT UNSIGNED NOT NULL,
    `codigo_id` BIGINT UNSIGNED NOT NULL,

    UNIQUE INDEX `codigos_vinculo_ativos_codigo_id_key`(`codigo_id`),
    UNIQUE INDEX `codigos_vinculo_ativos_personal_id_codigo_id_key`(`personal_id`, `codigo_id`),
    PRIMARY KEY (`personal_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `vinculos_ativos` (
    `aluno_id` BIGINT UNSIGNED NOT NULL,
    `vinculo_id` BIGINT UNSIGNED NOT NULL,

    UNIQUE INDEX `vinculos_ativos_vinculo_id_key`(`vinculo_id`),
    UNIQUE INDEX `vinculos_ativos_aluno_id_vinculo_id_key`(`aluno_id`, `vinculo_id`),
    PRIMARY KEY (`aluno_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `consentimentos_vigentes` (
    `aluno_id` BIGINT UNSIGNED NOT NULL,
    `consentimento_id` BIGINT UNSIGNED NOT NULL,

    UNIQUE INDEX `consentimentos_vigentes_consentimento_id_key`(`consentimento_id`),
    UNIQUE INDEX `consentimentos_vigentes_aluno_id_consentimento_id_key`(`aluno_id`, `consentimento_id`),
    PRIMARY KEY (`aluno_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 3) Chaves estrangeiras (ON DELETE CASCADE: sem o dono ou o registro, não há ativo).
ALTER TABLE `codigos_vinculo_ativos` ADD CONSTRAINT `codigos_vinculo_ativos_personal_id_codigo_id_fkey` FOREIGN KEY (`personal_id`, `codigo_id`) REFERENCES `codigos_vinculo`(`personal_id`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `vinculos_ativos` ADD CONSTRAINT `vinculos_ativos_aluno_id_vinculo_id_fkey` FOREIGN KEY (`aluno_id`, `vinculo_id`) REFERENCES `vinculos`(`aluno_id`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `consentimentos_vigentes` ADD CONSTRAINT `consentimentos_vigentes_aluno_id_consentimento_id_fkey` FOREIGN KEY (`aluno_id`, `consentimento_id`) REFERENCES `consentimentos`(`aluno_id`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- 4) Preenchimento com os registros ativos já existentes (regra antiga: sem revogado/encerrado).
INSERT INTO `codigos_vinculo_ativos` (`personal_id`, `codigo_id`)
  SELECT `personal_id`, `id` FROM `codigos_vinculo` WHERE `revogado_em` IS NULL;
INSERT INTO `vinculos_ativos` (`aluno_id`, `vinculo_id`)
  SELECT `aluno_id`, `id` FROM `vinculos` WHERE `encerrado_em` IS NULL;
INSERT INTO `consentimentos_vigentes` (`aluno_id`, `consentimento_id`)
  SELECT `aluno_id`, `id` FROM `consentimentos` WHERE `revogado_em` IS NULL;

-- 5) Remove as colunas geradas e seus índices únicos.
DROP INDEX `ux_codigo_ativo` ON `codigos_vinculo`;
DROP INDEX `ux_vinculo_ativo` ON `vinculos`;
DROP INDEX `ux_consentimento_vigente` ON `consentimentos`;
ALTER TABLE `codigos_vinculo` DROP COLUMN `ativo_marca`;
ALTER TABLE `vinculos` DROP COLUMN `ativo_marca`;
ALTER TABLE `consentimentos` DROP COLUMN `vigente_marca`;
