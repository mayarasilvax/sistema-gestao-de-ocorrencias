"use client";

import { useCallback, useSyncExternalStore } from "react";
const PREFIXO = "cbm:rascunho:";
const cache = new Map<string, unknown>();
const ouvintes = new Set<() => void>();
const notificar = () => ouvintes.forEach((fn) => fn());
const inscrever = (fn: () => void) => {
  ouvintes.add(fn);
  return () => {
    ouvintes.delete(fn);
  };
};

export function limparRascunhos() {
  cache.clear();
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const chave = sessionStorage.key(i);
      if (chave?.startsWith(PREFIXO)) sessionStorage.removeItem(chave);
    }
  } catch {
    /* O cache em memória funciona mesmo com armazenamento bloqueado. */
  }
  notificar();
}

/** Persistência restrita à aba, ao usuário e à ocorrência; nunca inclui senha/token. */
export function useRascunho<T>(
  chave: string,
  inicial: T,
  validar: (valor: unknown) => T | null,
) {
  const storageKey = PREFIXO + chave;
  const ler = useCallback((): T => {
    if (cache.has(storageKey)) return cache.get(storageKey) as T;
    let valor = inicial;
    try {
      const salvo = sessionStorage.getItem(storageKey);
      if (salvo) {
        const registro = JSON.parse(salvo);
        // Rascunhos expiram em 24h e ao encerrar a aba ou sair explicitamente.
        if (registro.versao === 1 && Date.now() - registro.data < 86400000)
          valor = validar(registro.valor) ?? inicial;
        else sessionStorage.removeItem(storageKey);
      }
    } catch {
      /* JSON inválido ou armazenamento bloqueado: iniciar com campos vazios. */
    }
    cache.set(storageKey, valor);
    return valor;
  }, [storageKey, inicial, validar]);
  const valor = useSyncExternalStore(inscrever, ler, () => inicial);
  const alterar = useCallback(
    (novo: T | ((atual: T) => T)) => {
      const atual = ler();
      const proximo =
        typeof novo === "function" ? (novo as (v: T) => T)(atual) : novo;
      if (JSON.stringify(atual) === JSON.stringify(proximo)) return;
      cache.set(storageKey, proximo);
      try {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify({ versao: 1, data: Date.now(), valor: proximo }),
        );
      } catch {
        /* Apenas memória nesta aba. */
      }
      notificar();
    },
    [ler, storageKey],
  );
  const apagar = useCallback(() => {
    cache.set(storageKey, inicial);
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      /* Sem armazenamento disponível. */
    }
    notificar();
  }, [inicial, storageKey]);
  return [valor, alterar, apagar] as const;
}
