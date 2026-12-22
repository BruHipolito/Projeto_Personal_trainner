import { GOOGLE_CLIENT_ID } from "../configuracao";

/**
 * Login com Google pelo Identity Services. Entrega um ID token ao back-end,
 * que verifica a assinatura. O client secret nunca sai do servidor.
 */
type IdentityServices = {
  initialize(opcoes: { client_id: string; callback: (resposta: { credential: string }) => void }): void;
  prompt(): void;
};

declare global {
  interface Window {
    google?: { accounts: { id: IdentityServices } };
  }
}

const URL_SCRIPT = "https://accounts.google.com/gsi/client";

export function googleConfigurado(): boolean {
  return GOOGLE_CLIENT_ID.length > 0;
}

function carregarScript(): Promise<void> {
  if (window.google) return Promise.resolve();
  return new Promise((resolver, rejeitar) => {
    const script = document.createElement("script");
    script.src = URL_SCRIPT;
    script.async = true;
    script.onload = () => resolver();
    script.onerror = () => rejeitar(new Error("Falha ao carregar o login Google"));
    document.head.appendChild(script);
  });
}

/** Abre o seletor de conta Google e entrega o ID token quando o usuário escolhe uma conta. */
export async function pedirIdTokenGoogle(aoReceber: (idToken: string) => void): Promise<void> {
  await carregarScript();
  const identidade = window.google?.accounts.id;
  if (!identidade) throw new Error("Login Google indisponível");
  identidade.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (resposta) => aoReceber(resposta.credential) });
  identidade.prompt();
}
