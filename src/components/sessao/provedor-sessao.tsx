"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { prazoSessao } from "@/lib/domain/prazo-sessao";
import { limparRascunhos } from "@/lib/hooks/use-rascunho";
import { Button } from "@/components/ui/button";
import type { UsuarioSessao } from "@/lib/domain/types";
import { api } from "@/lib/api/client";
import {
  gravarSessao,
  inscreverSessao,
  lerSessao,
  limparSessao,
  expirarSessao,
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
  const [aviso, setAviso] = useState(false);
  const sessao = useSyncExternalStore(
    inscreverSessao,
    lerSessao,
    sessaoNoServidor,
  );

  useEffect(() => {
    if (api.modo !== "http") return;
    function conferir() {
      const atual = lerSessao();
      if (!atual) {
        setAviso(false);
        return;
      }
      const prazo = prazoSessao(atual.token);
      if (!atual.usuario.papel || prazo === "expirada") {
        setAviso(false);
        expirarSessao();
      } else setAviso(prazo === "aviso");
    }
    const inicial = window.setTimeout(conferir, 0);
    const timer = window.setInterval(conferir, 15000);
    window.addEventListener("focus", conferir);
    return () => {
      window.clearTimeout(inicial);
      window.clearInterval(timer);
      window.removeEventListener("focus", conferir);
    };
  }, []);

  const entrar = useCallback(async (identificador: string, senha: string) => {
    const { token, usuario } = await api.login({ identificador, senha });
    setAviso(false);
    gravarSessao({ token, usuario });
  }, []);

  const sair = useCallback(() => {
    setAviso(false);
    limparRascunhos();
    try {
      sessionStorage.removeItem("cbm:retomar");
    } catch {
      /* Sem armazenamento. */
    }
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

  return (
    <Contexto.Provider value={valor}>
      {sessao && aviso && (
        <aside
          aria-label="Aviso da sessão"
          className="aviso-sessao border-b border-input bg-card p-4"
        >
          <p role="status">
            Sua sessão expira em menos de dois minutos. Entre novamente para
            continuar. Os rascunhos desta aba serão preservados.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-2"
            onClick={expirarSessao}
          >
            Entrar novamente
          </Button>
        </aside>
      )}
      {children}
    </Contexto.Provider>
  );
}

export function useSessao(): ContextoSessao {
  const contexto = useContext(Contexto);
  if (!contexto) {
    throw new Error("useSessao precisa estar dentro de <ProvedorSessao>.");
  }
  return contexto;
}
