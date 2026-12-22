/** Configuração pública do front. Nada secreto aqui: o bundle é público. */
export const URL_API: string = import.meta.env.VITE_URL_API ?? "http://localhost:3000/api/v1";

/** Client ID público do Google (Identity Services). Vazio desliga o login com Google. */
export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";
