/**
 * Prazos e limites de negócio (architecture §4.2, data-modeling §12).
 * Cada valor aponta para a regra que o define. Não duplicar estes números no código.
 */

/** Sessão expira após este número de dias sem uso (RN-03.2). */
export const DIAS_SESSAO_INATIVA = 7;

/** Vida máxima do access token, em minutos (architecture §5.1). */
export const MINUTOS_ACCESS_TOKEN = 10;

/** Vida absoluta da sessão, em dias. Proposta V1 (architecture §16). */
export const DIAS_SESSAO_ABSOLUTA = 30;

/** Tentativas de login inválidas seguidas antes do bloqueio (RN-03.1). */
export const TENTATIVAS_ATE_BLOQUEIO = 10;

/** Duração do bloqueio por tentativas, em minutos. Proposta V2 (architecture §16). */
export const MINUTOS_BLOQUEIO = 15;

/** Validade do link de confirmação de e-mail, em horas (RN-02A, UC-02-A). */
export const HORAS_CONFIRMACAO_EMAIL = 24;

/** Validade do link de recuperação de senha, em minutos (RN-14.1). */
export const MINUTOS_RECUPERACAO_SENHA = 30;

/** Prazo de resposta do personal a um relato de dor, em horas (RN-16.2). */
export const HORAS_PRAZO_RESPOSTA_DOR = 5;

/** Carência antes da purga de conta excluída, em dias (RN-15.3). */
export const DIAS_CARENCIA_EXCLUSAO = 30;

/** Tamanho máximo de página por cursor (architecture §7.1). */
export const LIMITE_MAXIMO_PAGINA = 100;

/** Versão da API, enviada no cabeçalho X-Versao-Api (architecture §10.4). */
export const VERSAO_API_PREFIXO = "/api/v1";

/** Limite de reenvios de confirmação de e-mail por hora (E-02A.2). */
export const LIMITE_REENVIOS_POR_HORA = 5;

/** Versão atual dos Termos de Uso e da Política de Privacidade aceitos no cadastro (RN-02.7). */
export const VERSAO_TERMOS = "2026-01";
