import { defineConfig } from "vitest/config";

/** Testes de integração: exigem MySQL com as migrations aplicadas (CI, job de banco). */
export default defineConfig({
  test: {
    environment: "node",
    include: ["test/integracao/**/*.test.ts"],
    passWithNoTests: false,
    // Um banco só: os testes apagam e recriam dados, então rodam em série.
    fileParallelism: false,
  },
});
