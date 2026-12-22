-- CreateTable
CREATE TABLE `usuarios` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` BINARY(16) NOT NULL,
    `papel` ENUM('PERSONAL', 'ALUNO') NOT NULL,
    `nome` VARCHAR(100) NOT NULL,
    `email` VARCHAR(254) NOT NULL,
    `senha_hash` VARCHAR(60) NULL,
    `google_sub` VARCHAR(255) NULL,
    `email_confirmado_em` DATETIME(3) NULL,
    `tentativas_falhas` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    `bloqueado_ate` DATETIME(3) NULL,
    `senha_alterada_em` DATETIME(3) NULL,
    `avatar_url` VARCHAR(500) NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizado_em` DATETIME(3) NOT NULL,
    `exclusao_solicitada_em` DATETIME(3) NULL,
    `ultima_exportacao_em` DATETIME(3) NULL,

    UNIQUE INDEX `usuarios_uuid_key`(`uuid`),
    UNIQUE INDEX `usuarios_email_key`(`email`),
    UNIQUE INDEX `usuarios_google_sub_key`(`google_sub`),
    INDEX `usuarios_papel_exclusao_solicitada_em_idx`(`papel`, `exclusao_solicitada_em`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tokens_acao` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `usuario_id` BIGINT UNSIGNED NOT NULL,
    `tipo` ENUM('CONFIRMAR_EMAIL', 'REDEFINIR_SENHA', 'CONFIRMAR_NOVO_EMAIL') NOT NULL,
    `token_hash` CHAR(64) NOT NULL,
    `email_novo` VARCHAR(254) NULL,
    `expira_em` DATETIME(3) NOT NULL,
    `usado_em` DATETIME(3) NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `tokens_acao_token_hash_key`(`token_hash`),
    INDEX `tokens_acao_usuario_id_tipo_criado_em_idx`(`usuario_id`, `tipo`, `criado_em`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessoes` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` BINARY(16) NOT NULL,
    `usuario_id` BIGINT UNSIGNED NOT NULL,
    `criada_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `ultimo_uso_em` DATETIME(3) NOT NULL,
    `expira_absoluta_em` DATETIME(3) NOT NULL,
    `revogada_em` DATETIME(3) NULL,
    `motivo_revogacao` ENUM('LOGOUT', 'TROCA_SENHA', 'TODOS_DISPOSITIVOS', 'REUSO_DETECTADO', 'EXPIRADA', 'CONTA_EXCLUIDA') NULL,
    `user_agent_resumo` VARCHAR(120) NULL,
    `ip_hash` CHAR(64) NULL,

    UNIQUE INDEX `sessoes_uuid_key`(`uuid`),
    INDEX `sessoes_usuario_id_revogada_em_idx`(`usuario_id`, `revogada_em`),
    INDEX `sessoes_ultimo_uso_em_idx`(`ultimo_uso_em`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `refresh_tokens` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `sessao_id` BIGINT UNSIGNED NOT NULL,
    `token_hash` CHAR(64) NOT NULL,
    `emitido_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `usado_em` DATETIME(3) NULL,

    UNIQUE INDEX `refresh_tokens_token_hash_key`(`token_hash`),
    INDEX `refresh_tokens_sessao_id_idx`(`sessao_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `auditoria_acessos` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `personal_usuario_id` BIGINT UNSIGNED NOT NULL,
    `aluno_usuario_id` BIGINT UNSIGNED NOT NULL,
    `recurso` ENUM('QUESTIONARIO', 'EXECUCOES', 'RELATOS', 'OBSERVACOES', 'TREINO_ATUAL', 'HISTORICO') NOT NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `ip_hash` CHAR(64) NULL,

    INDEX `auditoria_acessos_personal_usuario_id_criado_em_idx`(`personal_usuario_id`, `criado_em`),
    INDEX `auditoria_acessos_aluno_usuario_id_criado_em_idx`(`aluno_usuario_id`, `criado_em`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `personais` (
    `usuario_id` BIGINT UNSIGNED NOT NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`usuario_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `codigos_vinculo` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `personal_id` BIGINT UNSIGNED NOT NULL,
    `codigo` CHAR(8) NOT NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `revogado_em` DATETIME(3) NULL,
    `ativo_marca` TINYINT UNSIGNED GENERATED ALWAYS AS (IF(`revogado_em` IS NULL, 1, NULL)) STORED,

    UNIQUE INDEX `codigos_vinculo_codigo_key`(`codigo`),
    UNIQUE INDEX `ux_codigo_ativo`(`personal_id`, `ativo_marca`),
    INDEX `codigos_vinculo_personal_id_idx`(`personal_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `vinculos` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` BINARY(16) NOT NULL,
    `personal_id` BIGINT UNSIGNED NOT NULL,
    `aluno_id` BIGINT UNSIGNED NOT NULL,
    `codigo_id` BIGINT UNSIGNED NOT NULL,
    `iniciado_em` DATETIME(3) NOT NULL,
    `encerrado_em` DATETIME(3) NULL,
    `motivo_encerramento` ENUM('DESVINCULADO_PELO_PERSONAL', 'TROCA_DE_PERSONAL', 'CONTA_EXCLUIDA') NULL,
    `ativo_marca` TINYINT UNSIGNED GENERATED ALWAYS AS (IF(`encerrado_em` IS NULL, 1, NULL)) STORED,

    UNIQUE INDEX `vinculos_uuid_key`(`uuid`),
    UNIQUE INDEX `ux_vinculo_ativo`(`aluno_id`, `ativo_marca`),
    INDEX `vinculos_personal_id_encerrado_em_idx`(`personal_id`, `encerrado_em`),
    INDEX `vinculos_aluno_id_encerrado_em_idx`(`aluno_id`, `encerrado_em`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `observacoes_privadas` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `aluno_id` BIGINT UNSIGNED NOT NULL,
    `autor_personal_id` BIGINT UNSIGNED NOT NULL,
    `texto` VARCHAR(2000) NOT NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizado_em` DATETIME(3) NOT NULL,

    INDEX `observacoes_privadas_aluno_id_criado_em_idx`(`aluno_id`, `criado_em`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `questionarios` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `aluno_id` BIGINT UNSIGNED NOT NULL,
    `versao` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `peso_kg` DECIMAL(5, 1) NOT NULL,
    `altura_cm` SMALLINT UNSIGNED NOT NULL,
    `data_nascimento` DATE NOT NULL,
    `objetivo` ENUM('HIPERTROFIA', 'EMAGRECIMENTO', 'CONDICIONAMENTO', 'REABILITACAO', 'SAUDE_GERAL') NOT NULL,
    `dias_por_semana` TINYINT UNSIGNED NOT NULL,
    `tempo_por_treino_min` SMALLINT UNSIGNED NOT NULL,
    `nivel_experiencia` ENUM('INICIANTE', 'INTERMEDIARIO', 'AVANCADO') NOT NULL,
    `restricoes_texto` VARCHAR(1000) NULL,
    `atualizado_em` DATETIME(3) NOT NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `questionarios_aluno_id_key`(`aluno_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `problemas_saude` (
    `codigo` VARCHAR(40) NOT NULL,
    `descricao` VARCHAR(100) NOT NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`codigo`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `questionario_problemas` (
    `questionario_id` BIGINT UNSIGNED NOT NULL,
    `problema_codigo` VARCHAR(40) NOT NULL,

    PRIMARY KEY (`questionario_id`, `problema_codigo`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `equipamentos` (
    `codigo` VARCHAR(40) NOT NULL,
    `descricao` VARCHAR(100) NOT NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`codigo`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `questionario_equipamentos` (
    `questionario_id` BIGINT UNSIGNED NOT NULL,
    `equipamento_codigo` VARCHAR(40) NOT NULL,

    PRIMARY KEY (`questionario_id`, `equipamento_codigo`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `consentimentos` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `aluno_id` BIGINT UNSIGNED NOT NULL,
    `tipo` ENUM('DADOS_SAUDE_E_COMPARTILHAMENTO') NOT NULL,
    `versao_texto` VARCHAR(20) NOT NULL,
    `concedido_em` DATETIME(3) NOT NULL,
    `revogado_em` DATETIME(3) NULL,
    `vigente_marca` TINYINT UNSIGNED GENERATED ALWAYS AS (IF(`revogado_em` IS NULL, 1, NULL)) STORED,

    UNIQUE INDEX `ux_consentimento_vigente`(`aluno_id`, `vigente_marca`),
    INDEX `consentimentos_aluno_id_idx`(`aluno_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `termos_aceites` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `usuario_id` BIGINT UNSIGNED NOT NULL,
    `tipo` ENUM('TERMOS_USO', 'POLITICA_PRIVACIDADE') NOT NULL,
    `versao_texto` VARCHAR(20) NOT NULL,
    `aceito_em` DATETIME(3) NOT NULL,

    UNIQUE INDEX `termos_aceites_usuario_id_tipo_versao_texto_key`(`usuario_id`, `tipo`, `versao_texto`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `medicoes` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` BINARY(16) NOT NULL,
    `aluno_id` BIGINT UNSIGNED NOT NULL,
    `tipo` ENUM('PESO', 'CINTURA', 'QUADRIL', 'BRACO', 'COXA') NOT NULL,
    `valor` DECIMAL(5, 1) NOT NULL,
    `data` DATE NOT NULL,
    `origem` ENUM('QUESTIONARIO', 'MANUAL') NOT NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `medicoes_uuid_key`(`uuid`),
    INDEX `medicoes_aluno_id_tipo_data_idx`(`aluno_id`, `tipo`, `data`),
    UNIQUE INDEX `medicoes_aluno_id_tipo_data_key`(`aluno_id`, `tipo`, `data`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reconhecimentos_alerta` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `questionario_id` BIGINT UNSIGNED NOT NULL,
    `questionario_versao` INTEGER UNSIGNED NOT NULL,
    `personal_id` BIGINT UNSIGNED NOT NULL,
    `reconhecido_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `reconhecimentos_alerta_questionario_id_questionario_versao_p_key`(`questionario_id`, `questionario_versao`, `personal_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `exercicios` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` BINARY(16) NOT NULL,
    `criado_por_personal_id` BIGINT UNSIGNED NULL,
    `nome` VARCHAR(100) NOT NULL,
    `grupo` ENUM('PERNAS', 'COSTAS', 'PEITO', 'OMBROS', 'BRACOS', 'CORE') NOT NULL,
    `equipamento` VARCHAR(40) NULL,
    `imagem_url` VARCHAR(500) NULL,
    `imagem_publica_id` VARCHAR(200) NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `excluido_em` DATETIME(3) NULL,

    UNIQUE INDEX `exercicios_uuid_key`(`uuid`),
    INDEX `exercicios_criado_por_personal_id_excluido_em_idx`(`criado_por_personal_id`, `excluido_em`),
    INDEX `exercicios_grupo_excluido_em_idx`(`grupo`, `excluido_em`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `planos_treino` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` BINARY(16) NOT NULL,
    `tipo` ENUM('PADRAO', 'ALTERNATIVO', 'MODELO') NOT NULL,
    `status` ENUM('RASCUNHO', 'PUBLICADO', 'CANCELADO') NOT NULL,
    `personal_id` BIGINT UNSIGNED NOT NULL,
    `aluno_id` BIGINT UNSIGNED NULL,
    `plano_principal_id` BIGINT UNSIGNED NULL,
    `motivo_alternativo` ENUM('LESAO', 'DOR', 'RESTRICAO', 'PROBLEMA_SAUDE') NULL,
    `nome` VARCHAR(100) NULL,
    `valido_de` DATE NULL,
    `valido_ate` DATE NULL,
    `base_plano_id` BIGINT UNSIGNED NULL,
    `numero_versao` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `row_version` INTEGER UNSIGNED NOT NULL DEFAULT 1,
    `publicado_em` DATETIME(3) NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizado_em` DATETIME(3) NOT NULL,

    UNIQUE INDEX `planos_treino_uuid_key`(`uuid`),
    INDEX `planos_treino_aluno_id_status_tipo_valido_de_idx`(`aluno_id`, `status`, `tipo`, `valido_de`),
    INDEX `planos_treino_personal_id_aluno_id_idx`(`personal_id`, `aluno_id`),
    INDEX `planos_treino_personal_id_tipo_status_idx`(`personal_id`, `tipo`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `planos_dias` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `plano_id` BIGINT UNSIGNED NOT NULL,
    `dia_semana` TINYINT UNSIGNED NOT NULL,
    `rotulo` VARCHAR(60) NULL,
    `duracao_min` SMALLINT UNSIGNED NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `planos_dias_plano_id_dia_semana_key`(`plano_id`, `dia_semana`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `plano_itens` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` BINARY(16) NOT NULL,
    `dia_id` BIGINT UNSIGNED NOT NULL,
    `exercicio_id` BIGINT UNSIGNED NOT NULL,
    `ordem` TINYINT UNSIGNED NOT NULL,
    `series` TINYINT UNSIGNED NOT NULL,
    `repeticoes` SMALLINT UNSIGNED NULL,
    `tempo_segundos` SMALLINT UNSIGNED NULL,
    `carga_kg` DECIMAL(6, 2) NULL,
    `descanso_segundos` SMALLINT UNSIGNED NULL,
    `substituivel` BOOLEAN NOT NULL DEFAULT false,
    `observacao` VARCHAR(500) NULL,

    UNIQUE INDEX `plano_itens_uuid_key`(`uuid`),
    UNIQUE INDEX `plano_itens_dia_id_ordem_key`(`dia_id`, `ordem`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `plano_item_alternativas` (
    `plano_item_id` BIGINT UNSIGNED NOT NULL,
    `exercicio_id` BIGINT UNSIGNED NOT NULL,
    `ordem` TINYINT UNSIGNED NOT NULL,

    PRIMARY KEY (`plano_item_id`, `exercicio_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `series_executadas` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` BINARY(16) NOT NULL,
    `aluno_id` BIGINT UNSIGNED NOT NULL,
    `data` DATE NOT NULL,
    `exercicio_id` BIGINT UNSIGNED NOT NULL,
    `numero_serie` TINYINT UNSIGNED NOT NULL,
    `concluida_em` DATETIME(3) NULL,
    `carga_realizada_kg` DECIMAL(6, 2) NULL,
    `repeticoes_realizadas` SMALLINT UNSIGNED NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizado_em` DATETIME(3) NOT NULL,

    UNIQUE INDEX `series_executadas_uuid_key`(`uuid`),
    INDEX `series_executadas_aluno_id_exercicio_id_data_idx`(`aluno_id`, `exercicio_id`, `data`),
    INDEX `series_executadas_aluno_id_data_idx`(`aluno_id`, `data`),
    UNIQUE INDEX `series_executadas_aluno_id_data_exercicio_id_numero_serie_key`(`aluno_id`, `data`, `exercicio_id`, `numero_serie`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `comentarios_exercicio` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` BINARY(16) NOT NULL,
    `aluno_id` BIGINT UNSIGNED NOT NULL,
    `data` DATE NOT NULL,
    `exercicio_id` BIGINT UNSIGNED NOT NULL,
    `texto` VARCHAR(500) NOT NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `resposta_personal` VARCHAR(500) NULL,
    `respondido_por_personal_id` BIGINT UNSIGNED NULL,
    `respondido_em` DATETIME(3) NULL,

    UNIQUE INDEX `comentarios_exercicio_uuid_key`(`uuid`),
    INDEX `comentarios_exercicio_aluno_id_data_idx`(`aluno_id`, `data`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `substituicoes_exercicio` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `aluno_id` BIGINT UNSIGNED NOT NULL,
    `data` DATE NOT NULL,
    `plano_item_id` BIGINT UNSIGNED NOT NULL,
    `exercicio_original_id` BIGINT UNSIGNED NOT NULL,
    `exercicio_substituto_id` BIGINT UNSIGNED NOT NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `substituicoes_exercicio_aluno_id_data_idx`(`aluno_id`, `data`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `relatos_dor` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` BINARY(16) NOT NULL,
    `aluno_id` BIGINT UNSIGNED NOT NULL,
    `personal_id` BIGINT UNSIGNED NOT NULL,
    `data` DATE NOT NULL,
    `exercicio_id` BIGINT UNSIGNED NULL,
    `intensidade` TINYINT UNSIGNED NOT NULL,
    `descricao` VARCHAR(500) NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `status` ENUM('ABERTO', 'ATENDIDO') NOT NULL DEFAULT 'ABERTO',
    `atendido_em` DATETIME(3) NULL,
    `plano_atendimento_id` BIGINT UNSIGNED NULL,

    UNIQUE INDEX `relatos_dor_uuid_key`(`uuid`),
    INDEX `relatos_dor_personal_id_status_criado_em_idx`(`personal_id`, `status`, `criado_em`),
    INDEX `relatos_dor_aluno_id_data_idx`(`aluno_id`, `data`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessoes_treino` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `aluno_id` BIGINT UNSIGNED NOT NULL,
    `data` DATE NOT NULL,
    `iniciado_em` DATETIME(3) NOT NULL,
    `concluido_em` DATETIME(3) NULL,
    `duracao_real_min` SMALLINT UNSIGNED NULL,

    UNIQUE INDEX `sessoes_treino_aluno_id_data_key`(`aluno_id`, `data`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `outbox_eventos` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `uuid` BINARY(16) NOT NULL,
    `tipo` VARCHAR(80) NOT NULL,
    `agregado_tipo` VARCHAR(60) NOT NULL,
    `agregado_id` BIGINT UNSIGNED NOT NULL,
    `payload` JSON NOT NULL,
    `criado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `processado_em` DATETIME(3) NULL,
    `tentativas` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    `ultimo_erro` VARCHAR(500) NULL,

    UNIQUE INDEX `outbox_eventos_uuid_key`(`uuid`),
    INDEX `outbox_eventos_processado_em_criado_em_idx`(`processado_em`, `criado_em`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `avisos_enviados` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `chave` VARCHAR(120) NOT NULL,
    `enviado_em` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `avisos_enviados_chave_key`(`chave`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `tokens_acao` ADD CONSTRAINT `tokens_acao_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sessoes` ADD CONSTRAINT `sessoes_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `refresh_tokens` ADD CONSTRAINT `refresh_tokens_sessao_id_fkey` FOREIGN KEY (`sessao_id`) REFERENCES `sessoes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `auditoria_acessos` ADD CONSTRAINT `auditoria_acessos_personal_usuario_id_fkey` FOREIGN KEY (`personal_usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `auditoria_acessos` ADD CONSTRAINT `auditoria_acessos_aluno_usuario_id_fkey` FOREIGN KEY (`aluno_usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `personais` ADD CONSTRAINT `personais_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `codigos_vinculo` ADD CONSTRAINT `codigos_vinculo_personal_id_fkey` FOREIGN KEY (`personal_id`) REFERENCES `personais`(`usuario_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vinculos` ADD CONSTRAINT `vinculos_personal_id_fkey` FOREIGN KEY (`personal_id`) REFERENCES `personais`(`usuario_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vinculos` ADD CONSTRAINT `vinculos_aluno_id_fkey` FOREIGN KEY (`aluno_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vinculos` ADD CONSTRAINT `vinculos_codigo_id_fkey` FOREIGN KEY (`codigo_id`) REFERENCES `codigos_vinculo`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `observacoes_privadas` ADD CONSTRAINT `observacoes_privadas_aluno_id_fkey` FOREIGN KEY (`aluno_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `observacoes_privadas` ADD CONSTRAINT `observacoes_privadas_autor_personal_id_fkey` FOREIGN KEY (`autor_personal_id`) REFERENCES `personais`(`usuario_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `questionarios` ADD CONSTRAINT `questionarios_aluno_id_fkey` FOREIGN KEY (`aluno_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `questionario_problemas` ADD CONSTRAINT `questionario_problemas_questionario_id_fkey` FOREIGN KEY (`questionario_id`) REFERENCES `questionarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `questionario_problemas` ADD CONSTRAINT `questionario_problemas_problema_codigo_fkey` FOREIGN KEY (`problema_codigo`) REFERENCES `problemas_saude`(`codigo`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `questionario_equipamentos` ADD CONSTRAINT `questionario_equipamentos_questionario_id_fkey` FOREIGN KEY (`questionario_id`) REFERENCES `questionarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `questionario_equipamentos` ADD CONSTRAINT `questionario_equipamentos_equipamento_codigo_fkey` FOREIGN KEY (`equipamento_codigo`) REFERENCES `equipamentos`(`codigo`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `consentimentos` ADD CONSTRAINT `consentimentos_aluno_id_fkey` FOREIGN KEY (`aluno_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `termos_aceites` ADD CONSTRAINT `termos_aceites_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `medicoes` ADD CONSTRAINT `medicoes_aluno_id_fkey` FOREIGN KEY (`aluno_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reconhecimentos_alerta` ADD CONSTRAINT `reconhecimentos_alerta_questionario_id_fkey` FOREIGN KEY (`questionario_id`) REFERENCES `questionarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reconhecimentos_alerta` ADD CONSTRAINT `reconhecimentos_alerta_personal_id_fkey` FOREIGN KEY (`personal_id`) REFERENCES `personais`(`usuario_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exercicios` ADD CONSTRAINT `exercicios_criado_por_personal_id_fkey` FOREIGN KEY (`criado_por_personal_id`) REFERENCES `personais`(`usuario_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `planos_treino` ADD CONSTRAINT `planos_treino_personal_id_fkey` FOREIGN KEY (`personal_id`) REFERENCES `personais`(`usuario_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `planos_treino` ADD CONSTRAINT `planos_treino_aluno_id_fkey` FOREIGN KEY (`aluno_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `planos_treino` ADD CONSTRAINT `planos_treino_plano_principal_id_fkey` FOREIGN KEY (`plano_principal_id`) REFERENCES `planos_treino`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `planos_treino` ADD CONSTRAINT `planos_treino_base_plano_id_fkey` FOREIGN KEY (`base_plano_id`) REFERENCES `planos_treino`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `planos_dias` ADD CONSTRAINT `planos_dias_plano_id_fkey` FOREIGN KEY (`plano_id`) REFERENCES `planos_treino`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `plano_itens` ADD CONSTRAINT `plano_itens_dia_id_fkey` FOREIGN KEY (`dia_id`) REFERENCES `planos_dias`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `plano_itens` ADD CONSTRAINT `plano_itens_exercicio_id_fkey` FOREIGN KEY (`exercicio_id`) REFERENCES `exercicios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `plano_item_alternativas` ADD CONSTRAINT `plano_item_alternativas_plano_item_id_fkey` FOREIGN KEY (`plano_item_id`) REFERENCES `plano_itens`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `plano_item_alternativas` ADD CONSTRAINT `plano_item_alternativas_exercicio_id_fkey` FOREIGN KEY (`exercicio_id`) REFERENCES `exercicios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `series_executadas` ADD CONSTRAINT `series_executadas_aluno_id_fkey` FOREIGN KEY (`aluno_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `series_executadas` ADD CONSTRAINT `series_executadas_exercicio_id_fkey` FOREIGN KEY (`exercicio_id`) REFERENCES `exercicios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `comentarios_exercicio` ADD CONSTRAINT `comentarios_exercicio_aluno_id_fkey` FOREIGN KEY (`aluno_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `comentarios_exercicio` ADD CONSTRAINT `comentarios_exercicio_exercicio_id_fkey` FOREIGN KEY (`exercicio_id`) REFERENCES `exercicios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `comentarios_exercicio` ADD CONSTRAINT `comentarios_exercicio_respondido_por_personal_id_fkey` FOREIGN KEY (`respondido_por_personal_id`) REFERENCES `personais`(`usuario_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `substituicoes_exercicio` ADD CONSTRAINT `substituicoes_exercicio_aluno_id_fkey` FOREIGN KEY (`aluno_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `substituicoes_exercicio` ADD CONSTRAINT `substituicoes_exercicio_plano_item_id_fkey` FOREIGN KEY (`plano_item_id`) REFERENCES `plano_itens`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `substituicoes_exercicio` ADD CONSTRAINT `substituicoes_exercicio_exercicio_original_id_fkey` FOREIGN KEY (`exercicio_original_id`) REFERENCES `exercicios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `substituicoes_exercicio` ADD CONSTRAINT `substituicoes_exercicio_exercicio_substituto_id_fkey` FOREIGN KEY (`exercicio_substituto_id`) REFERENCES `exercicios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `relatos_dor` ADD CONSTRAINT `relatos_dor_aluno_id_fkey` FOREIGN KEY (`aluno_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `relatos_dor` ADD CONSTRAINT `relatos_dor_personal_id_fkey` FOREIGN KEY (`personal_id`) REFERENCES `personais`(`usuario_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `relatos_dor` ADD CONSTRAINT `relatos_dor_exercicio_id_fkey` FOREIGN KEY (`exercicio_id`) REFERENCES `exercicios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `relatos_dor` ADD CONSTRAINT `relatos_dor_plano_atendimento_id_fkey` FOREIGN KEY (`plano_atendimento_id`) REFERENCES `planos_treino`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sessoes_treino` ADD CONSTRAINT `sessoes_treino_aluno_id_fkey` FOREIGN KEY (`aluno_id`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;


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
-- Índices únicos parciais emulados com colunas geradas
-- (MySQL não tem índice único com WHERE; NULL não conflita em índice UNIQUE.)
-- -----------------------------------------------------------------------------

-- Estas colunas geradas (codigos_vinculo.ativo_marca, vinculos.ativo_marca,
-- consentimentos.vigente_marca) estão declaradas dentro de CREATE TABLE e dependem
-- só de revogado_em/encerrado_em. Não dependem das colunas de FK: o MySQL 8 proíbe
-- ON DELETE/ON UPDATE CASCADE em FK cuja coluna base é usada por coluna gerada STORED
-- (ERROR 1215, Cannot add foreign key constraint).
