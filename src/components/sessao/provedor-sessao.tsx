"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { UsuarioSessao } from "@/lib/domain/types";
import { api } from "@/lib/api/client";
import {
  gravarSessao,
  inscreverSessao,
  lerSessao,
  limparSessao,
  sessaoNoServidor,
} from "@/lib/api/sessao";

interface ContextoSessao {
  usuario: UsuarioSessao | null;
  /** `true` até a hidratação terminar, quando a sessão ainda não foi lida. */
  carregando: boolean;
  entrar: (identificador: string, senha: string) => Promise<void>;
  sair: () => void;
}

const Contexto = createContext<ContextoSessao | null>(null);

/** Nenhuma inscrição: o valor muda uma vez só, do servidor para o cliente. */
const semInscricao = () => () => {};

/**
 * Detector de hidratação sem efeito colateral: no servidor devolve `false`,
 * no cliente `true`. É o que distingue "ainda não li a sessão" de "não há
 * sessão", evitando redirecionar para o login antes da hora.
 */
function useHidratado(): boolean {
  return useSyncExternalStore(
    semInscricao,
    () => true,
    () => false,
  );
}

export function ProvedorSessao({ children }: { children: React.ReactNode }) {
  const hidratado = useHidratado();
  const sessao = useSyncExternalStore(
    inscreverSessao,
    lerSessao,
    sessaoNoServidor,
  );

  const entrar = useCallback(async (identificador: string, senha: string) => {
    const { token, usuario } = await api.login({ identificador, senha });
    gravarSessao({ token, usuario });
  }, []);

  const sair = useCallback(() => {
    limparSessao();
  }, []);

  const valor = useMemo(
    () => ({
      usuario: sessao?.usuario ?? null,
      carregando: !hidratado,
      entrar,
      sair,
    }),
    [sessao, hidratado, entrar, sair],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao(): ContextoSessao {
  const contexto = useContext(Contexto);
  if (!contexto) {
    throw new Error("useSessao precisa estar dentro de <ProvedorSessao>.");
  }
  return contexto;
}
