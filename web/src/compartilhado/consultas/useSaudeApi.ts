import { useQuery } from "@tanstack/react-query";
import { URL_API } from "../../configuracao";

export type SaudeApi = { status: string };

/** Consulta /saude da API (fora do prefixo /api/v1). Primeiro uso do TanStack Query no front. */
export async function buscarSaudeApi(): Promise<SaudeApi> {
  const resposta = await fetch(new URL("/saude", URL_API));
  if (!resposta.ok) throw new Error(`Saúde da API respondeu ${resposta.status}`);
  return (await resposta.json()) as SaudeApi;
}

export function useSaudeApi() {
  return useQuery({ queryKey: ["saude-api"], queryFn: buscarSaudeApi, staleTime: 60_000 });
}
