import { readFileSync } from "node:fs";
import { carregarConfiguracao, ErroConfiguracao } from "./configuracao/env.js";
import { montarDependencias } from "./composicao/container.js";

/** Ponto de entrada: valida a configuração, monta as dependências e sobe o HTTP. */

const versaoApi = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version as string;

let config;
try {
  config = carregarConfiguracao();
} catch (erro) {
  if (erro instanceof ErroConfiguracao) {
    console.error(erro.message);
    process.exit(1);
  }
  throw erro;
}

const { logger, banco, app } = montarDependencias(config, versaoApi);

const servidor = app.listen(config.PORT, () => {
  logger.info({ porta: config.PORT, versao: versaoApi }, "API no ar");
});

function encerrar(sinal: string): void {
  logger.info({ sinal }, "encerrando");
  servidor.close(() => {
    void banco.$disconnect().finally(() => process.exit(0));
  });
}

process.on("SIGTERM", () => encerrar("SIGTERM"));
process.on("SIGINT", () => encerrar("SIGINT"));
