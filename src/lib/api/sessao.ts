import type { UsuarioSessao } from "../domain/types";

/**
 * Sessão do bombeiro de plantão, guardada no navegador.
 *
 * Exposta como store observável (inscrever/ler) para ser consumida via
 * `useSyncExternalStore` — o caminho idiomático do React para estado que vive
 * fora dele. Isso evita tanto o `setState` dentro de efeito quanto o
 * descompasso de hidratação de ler o localStorage durante a renderização.
 *
 * No back-end definitivo o token deve virar um JWT com expiração; aqui ele
 * serve para identificar quem assina cada ação na trilha de auditoria.
 */

const CHAVE = "cbm:sessao:v1";

export interface Sessao {
  token: string;
  usuario: UsuarioSessao;
}

const ouvintes = new Set<() => void>();

/**
 * O snapshot precisa ser referencialmente estável entre chamadas, senão
 * `useSyncExternalStore` entra em laço de renderização. Por isso o valor fica
 * em cache e só é recalculado quando a sessão realmente muda.
 */
let cache: Sessao | null = null;
let cacheCarregado = false;

function lerDoStorage(): Sessao | null {
  if (typeof window === "undefined") return null;
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    return bruto ? (JSON.parse(bruto) as Sessao) : null;
  } catch {
    return null;
  }
}

function notificar(): void {
  for (const ouvinte of ouvintes) ouvinte();
}

export function lerSessao(): Sessao | null {
  if (!cacheCarregado) {
    cache = lerDoStorage();
    cacheCarregado = true;
  }
  return cache;
}

export function gravarSessao(sessao: Sessao): void {
  cache = sessao;
  cacheCarregado = true;
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(sessao));
  } catch {
    // Storage indisponível: a sessão vale apenas para esta aba.
  }
  notificar();
}

export function limparSessao(): void {
  cache = null;
  cacheCarregado = true;
  try {
    window.localStorage.removeItem(CHAVE);
  } catch {
    // Nada a fazer.
  }
  notificar();
}

export function inscreverSessao(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

/** No servidor não há sessão: a leitura real acontece após a hidratação. */
export function sessaoNoServidor(): Sessao | null {
  return null;
}

/** Guarda somente o destino e a matrícula para retorno após reautenticação. */
export function expirarSessao(): void {
  const atual = lerSessao();
  try {
    if (atual && window.location.pathname !== "/login")
      sessionStorage.setItem(
        "cbm:retomar",
        JSON.stringify({
          matricula: atual.usuario.matricula,
          destino: window.location.pathname + window.location.search,
        }),
      );
  } catch {
    /* Reautenticação continua disponível sem armazenamento. */
  }
  limparSessao();
}
export function destinoAposLogin(matricula: string): string {
  try {
    const bruto = sessionStorage.getItem("cbm:retomar");
    sessionStorage.removeItem("cbm:retomar");
    const retorno = bruto ? JSON.parse(bruto) : null;
    if (
      retorno?.matricula === matricula &&
      typeof retorno.destino === "string" &&
      /^\/(?!\/)/.test(retorno.destino) &&
      !retorno.destino.includes(String.fromCharCode(92)) &&
      !retorno.destino.startsWith("/login")
    )
      return retorno.destino;
  } catch {
    /* Destino padrão em caso de JSON inválido. */
  }
  return "/";
}
