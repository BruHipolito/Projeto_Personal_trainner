// @ts-check
import tseslint from "typescript-eslint";
import boundaries from "eslint-plugin-boundaries";

/**
 * Regras de fronteira da arquitetura (architecture §2.1 e §4.4).
 * Violação quebra o build: o domínio não importa nada de outras camadas,
 * a interface não importa infraestrutura, a aplicação não importa interface.
 */

const DOMINIO = "dominio-compartilhado";
const APLICACAO = "aplicacao-compartilhado";
const INFRA = "infra-compartilhado";
const INTERFACE = "interface-compartilhado";
const CONFIG = "configuracao";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**", "prisma/**", "coverage/**"] },
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.ts", "test/**/*.ts"],
    plugins: { boundaries },
    settings: {
      "import/resolver": {
        typescript: { project: "./tsconfig.json", alwaysTryTypes: true },
      },
      "boundaries/elements": [
        { type: DOMINIO, pattern: "src/compartilhado/dominio/**" },
        { type: APLICACAO, pattern: "src/compartilhado/aplicacao/**" },
        { type: INFRA, pattern: "src/compartilhado/infraestrutura/**" },
        { type: INTERFACE, pattern: "src/compartilhado/interface/**" },
        { type: CONFIG, pattern: "src/configuracao/**" },
        { type: "composicao", pattern: "src/composicao/**" },
        { type: "identidade-dominio", pattern: "src/contextos/identidade/dominio/**" },
        { type: "identidade-aplicacao", pattern: "src/contextos/identidade/aplicacao/**" },
        { type: "identidade-infra", pattern: "src/contextos/identidade/infraestrutura/**" },
        { type: "identidade-interface", pattern: "src/contextos/identidade/interface/**" },
      ],
      "boundaries/files": [
        { pattern: "src/*.ts", category: "raiz" },
        // API pública do contexto identidade (architecture §4.2): único arquivo importável de fora.
        { pattern: "src/contextos/identidade/index.ts", category: "identidade-publico" },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          checkUnknownLocals: true,
          policies: [
            {
              from: { element: { type: DOMINIO } },
              allow: { to: { element: { types: [DOMINIO, CONFIG] } } },
            },
            {
              from: { element: { type: APLICACAO } },
              allow: { to: { element: { types: [DOMINIO, APLICACAO, CONFIG] } } },
            },
            {
              from: { element: { type: INTERFACE } },
              allow: { to: { element: { types: [DOMINIO, APLICACAO, INTERFACE, CONFIG] } } },
            },
            {
              from: { element: { type: INFRA } },
              allow: { to: { element: { types: [DOMINIO, APLICACAO, INFRA, CONFIG] } } },
            },
            {
              from: { element: { type: CONFIG } },
              allow: { to: { element: { types: [CONFIG] } } },
            },
            {
              from: { element: { type: "composicao" } },
              allow: [
                { to: { element: { types: ["*"] } } },
                { to: { file: { categories: ["raiz", "identidade-publico"] } } },
              ],
            },
            {
              from: { element: { type: "identidade-dominio" } },
              allow: { to: { element: { types: [DOMINIO, "identidade-dominio", CONFIG] } } },
            },
            {
              from: { element: { type: "identidade-aplicacao" } },
              allow: { to: { element: { types: [DOMINIO, APLICACAO, "identidade-dominio", "identidade-aplicacao", CONFIG] } } },
            },
            {
              from: { element: { type: "identidade-infra" } },
              allow: { to: { element: { types: [DOMINIO, APLICACAO, INFRA, "identidade-dominio", "identidade-aplicacao", "identidade-infra", CONFIG] } } },
            },
            {
              from: { element: { type: "identidade-interface" } },
              allow: { to: { element: { types: [DOMINIO, APLICACAO, INTERFACE, "identidade-dominio", "identidade-aplicacao", "identidade-interface", CONFIG] } } },
            },
            {
              from: { file: { categories: ["identidade-publico"] } },
              allow: { to: { element: { types: ["identidade-dominio", "identidade-aplicacao", "identidade-infra", "identidade-interface", CONFIG] } } },
            },
            {
              from: { file: { categories: ["raiz"] } },
              allow: { to: { element: { types: [INTERFACE, CONFIG, "composicao", APLICACAO, DOMINIO, INFRA] } } },
            },
          ],
        },
      ],
    },
  },
);
