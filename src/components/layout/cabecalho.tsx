"use client";

import Link from "next/link";
import { usePermissao } from "@/components/sessao/guardar-papel";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { LogoBombeiros } from "@/components/marca/logo-bombeiros";
import { useSessao } from "@/components/sessao/provedor-sessao";

const ITENS = [
  { href: "/", rotulo: "Início" },
  { href: "/ocorrencias/nova", rotulo: "Nova ocorrência" },
  { href: "/ocorrencias", rotulo: "Central" },
  { href: "/consulta", rotulo: "Consulta" },
  { href: "/dashboard", rotulo: "Dashboard" },
] as const;

function estaAtivo(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  // "/ocorrencias/nova" não deve acender também o item "Central".
  if (href === "/ocorrencias") {
    return pathname === "/ocorrencias" || /^\/ocorrencias\/(?!nova)/.test(pathname);
  }
  return pathname.startsWith(href);
}

export function Cabecalho() {
  const podeAbrir = usePermissao("PLANTONISTA");
  const pathname = usePathname();
  const router = useRouter();
  const { usuario, sair } = useSessao();

  function encerrar() {
    sair();
    router.replace("/login");
  }

  return (
    <header className="bg-primary text-primary-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:items-center">
          <LogoBombeiros className="h-9 w-auto shrink-0" />
          <span className="min-w-0">
            <span className="block break-words text-lg font-bold tracking-tight sm:text-xl">
              CORPO DE BOMBEIROS
            </span>
            <span className="block break-words text-[11px] text-primary-foreground/80 sm:text-xs">
              Sistema Integrado de Registro e Consulta de Ocorrências
            </span>
          </span>
        </Link>

        {usuario ? (
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-right text-xs leading-tight text-primary-foreground/85 sm:block">
              <span className="flex items-center justify-end gap-1.5 font-semibold text-primary-foreground">
                <UserRound className="size-3.5" aria-hidden />
                {usuario.nome}
              </span>
              <span className="tabular">Matrícula {usuario.matricula}{usuario.papel ? ` · ${usuario.papel === "PLANTONISTA" ? "Plantonista" : "Bombeiro"}` : ""}</span>
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={encerrar}
              className="text-primary-foreground hover:bg-white/15 hover:text-primary-foreground"
            >
              <LogOut className="size-4" aria-hidden />
              Sair
            </Button>
          </div>
        ) : null}
      </div>

      {usuario ? (
        <nav
          aria-label="Navegação principal"
          className="border-t border-white/15 bg-brand-escuro"
        >
          <ul className="mx-auto flex w-full max-w-6xl flex-wrap gap-1 px-2 sm:px-4">
            {ITENS.filter((item) => item.href !== "/ocorrencias/nova" || podeAbrir).map((item) => {
              const ativo = estaAtivo(pathname, item.href);
              return (
                <li key={item.href} className="min-w-0">
                  <Link
                    href={item.href}
                    aria-current={ativo ? "page" : undefined}
                    className={cn(
                      "block whitespace-normal break-words border-b-[3px] px-3 py-2.5 text-sm font-medium transition-colors sm:px-4",
                      ativo
                        ? "border-white text-white"
                        : "border-transparent text-primary-foreground/75 hover:border-white/40 hover:text-white",
                    )}
                  >
                    {item.rotulo}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
