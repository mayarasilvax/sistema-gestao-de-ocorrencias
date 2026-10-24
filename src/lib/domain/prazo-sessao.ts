/** Apenas orienta a interface; a API verifica a autenticidade do token. */
export function prazoSessao(
  token: string,
  agora = Date.now(),
): "ativa" | "aviso" | "expirada" {
  try {
    const parte = token.split(".")[1];
    const dados = JSON.parse(atob(parte.replace(/-/g, "+").replace(/_/g, "/")));
    if (
      typeof dados.exp !== "number" ||
      !Number.isFinite(dados.exp) ||
      dados.exp * 1000 <= agora
    )
      return "expirada";
    return dados.exp * 1000 - agora <= 120000 ? "aviso" : "ativa";
  } catch {
    return "expirada";
  }
}
