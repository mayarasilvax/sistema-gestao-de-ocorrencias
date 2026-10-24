"use client";

import { useSessao } from "./provedor-sessao";
import { api } from "@/lib/api/client";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function usePermissao(papel: "PLANTONISTA" | "BOMBEIRO") {
  const { usuario } = useSessao();
  return api.modo === "mock" || usuario?.papel === papel;
}

export function GuardarPapel({ papel, children }: {
  papel: "PLANTONISTA" | "BOMBEIRO";
  children: React.ReactNode;
}) {
  const permitido = usePermissao(papel);
  if (!permitido) return <Alert><AlertDescription>
    Esta operação exige o perfil {papel === "PLANTONISTA" ? "Plantonista" : "Bombeiro"}.
    Use Sair para entrar com a conta correspondente.
  </AlertDescription></Alert>;
  return children;
}
