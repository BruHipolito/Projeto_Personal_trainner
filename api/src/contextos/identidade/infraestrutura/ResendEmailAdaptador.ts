import type { EmailPort } from "../aplicacao/portas/servicos.js";
import { ErroInfraestrutura } from "../../../compartilhado/dominio/erros/erros.js";

const URL_RESEND = "https://api.resend.com/emails";

/**
 * Envio de e-mail pela API HTTP do Resend (architecture §4.2). Sem SDK: uma chamada fetch.
 * Não registra o corpo da mensagem nem o destinatário em log.
 */
export function criarResendEmailAdaptador(opcoes: { apiKey: string; remetente: string; fetchImpl?: typeof fetch }): EmailPort {
  const fetchFn = opcoes.fetchImpl ?? fetch;
  return {
    async enviar(mensagem) {
      const resposta = await fetchFn(URL_RESEND, {
        method: "POST",
        headers: { Authorization: `Bearer ${opcoes.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: opcoes.remetente, to: [mensagem.para], subject: mensagem.assunto, text: mensagem.texto }),
      });
      if (!resposta.ok) {
        throw new ErroInfraestrutura("EMAIL.FALHA_ENVIO", "Falha ao enviar e-mail.", 502);
      }
    },
  };
}
