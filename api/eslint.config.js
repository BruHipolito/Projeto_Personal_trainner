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
      ],
      "boundaries/files": [{ pattern: "src/*.ts", category: "raiz" }],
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
                { to: { file: { categories: ["raiz"] } } },
              ],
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
