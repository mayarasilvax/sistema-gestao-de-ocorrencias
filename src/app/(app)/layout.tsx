"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import { expirarSessao } from "@/lib/api/sessao";
import { Button } from "@/components/ui/button";
import { Cabecalho } from "@/components/layout/cabecalho";
import { useSessao } from "@/components/sessao/provedor-sessao";

/**
 * Área autenticada.
 *
 * A guarda é feita no cliente porque a sessão do MVP vive no localStorage —
 * um middleware não enxergaria esse dado. Com o back-end definitivo, o ideal é
 * trocar por um cookie httpOnly validado em `middleware.ts`.
 */
export default function LayoutAplicacao({
  children,
}: {
  children: React.ReactNode;
}) {
  const { usuario, carregando } = useSessao();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (!usuario) return;
    let observador: MutationObserver | undefined;
    const focarTitulo = () => {
      const titulo = document.querySelector<HTMLElement>("main h1");
      if (titulo) { titulo.focus(); observador?.disconnect(); return true; }
      return false;
    };
    const frame = requestAnimationFrame(() => {
      if (!focarTitulo()) { observador = new MutationObserver(focarTitulo); observador.observe(document.body, { childList: true, subtree: true }); }
    });
    return () => { cancelAnimationFrame(frame); observador?.disconnect(); };
  }, [pathname, usuario]);

  useEffect(() => {
    if (!carregando && !usuario) router.replace("/login");
  }, [carregando, usuario, router]);

  if (carregando || !usuario) {
    return (
      <main id="conteudo-principal" tabIndex={-1} role="status" className="flex min-h-svh items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
        <span className="sr-only">Carregando…</span>
      </main>
    );
  }

  return (
    <div className="flex min-h-svh flex-col">
      <Cabecalho />
      <main id="conteudo-principal" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
      <footer className="border-t border-border bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-4 text-xs text-muted-foreground sm:px-6">
          <p>{usuario.quartel} · Sessão de {usuario.patente} {usuario.nome}</p>
          <Button type="button" variant="link" onClick={expirarSessao} aria-describedby="renovar-ajuda">Renovar acesso</Button>
          <p id="renovar-ajuda">Entre novamente para renovar a sessão mantendo os rascunhos desta aba.</p>
        </div>
      </footer>
    </div>
  );
}
