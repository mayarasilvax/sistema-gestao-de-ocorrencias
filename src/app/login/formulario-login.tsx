"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LogoBombeiros } from "@/components/marca/logo-bombeiros";
import { useSessao } from "@/components/sessao/provedor-sessao";
import { BOMBEIROS } from "@/lib/domain/catalogos";
import { api } from "@/lib/api/client";
import { destinoAposLogin } from "@/lib/api/sessao";
import { ErroApi } from "@/lib/api/contratos";

export function FormularioLogin() {
  const router = useRouter();
  const { usuario, carregando, entrar } = useSessao();

  const [identificador, setIdentificador] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Quem já tem sessão válida não precisa ver esta tela.
  useEffect(() => {
    if (!carregando && usuario) router.replace(destinoAposLogin(usuario.matricula));
    else if (!carregando) document.querySelector<HTMLElement>("h1")?.focus();
  }, [carregando, usuario, router]);

  async function aoEnviar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(identificador, senha);
    } catch (falha) {
      setErro(
        falha instanceof ErroApi
          ? falha.message
          : "Não foi possível entrar. Tente novamente.",
      );
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <LogoBombeiros className="h-9 w-auto shrink-0" />
          <span className="min-w-0">
            <span className="block break-words text-lg font-bold tracking-tight sm:text-xl">
              CORPO DE BOMBEIROS
            </span>
            <span className="block break-words text-[11px] text-primary-foreground/80 sm:text-xs">
              Sistema Integrado de Registro e Consulta de Ocorrências
            </span>
          </span>
        </div>
      </header>

      <main id="conteudo-principal" tabIndex={-1} className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="cartao-secao p-6 sm:p-8">
            <h1 tabIndex={-1} className="titulo-secao mb-1">Acesso ao sistema</h1>
            <p className="mb-6 mt-3 text-sm text-muted-foreground">
              Informe sua matrícula e senha para iniciar o plantão. Todas as
              ações ficam registradas na trilha de auditoria.
            </p>

            <form onSubmit={aoEnviar} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="identificador">Matrícula</Label>
                <Input
                  id="identificador"
                  name="identificador"
                  inputMode="numeric"
                  autoComplete="username"
                  placeholder="Ex.: 101234"
                  value={identificador}
                  onChange={(e) => setIdentificador(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="senha">Senha</Label>
                <Input
                  id="senha"
                  name="senha"
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  required
                />
              </div>

              <Button type="button" variant="outline" aria-pressed={mostrarSenha} aria-controls="senha" onClick={() => setMostrarSenha(v => !v)}>{mostrarSenha ? "Ocultar senha" : "Mostrar senha"}</Button>
              <p className="text-sm text-muted-foreground">Após expiração da sessão, use a mesma conta para retomar seu rascunho nesta aba.</p>
              {erro ? (
                <Alert variant="destructive" role="alert">
                  <AlertDescription>{erro}</AlertDescription>
                </Alert>
              ) : null}

              <Button type="submit" className="w-full" disabled={enviando}>
                {enviando ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                    Entrando…
                  </>
                ) : (
                  "Entrar no plantão"
                )}
              </Button>
            </form>
          </div>

          {api.modo === "mock" ? <div className="mt-4 rounded-md border border-dashed border-border bg-card/60 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <ShieldCheck className="size-4 text-primary" aria-hidden />
              Ambiente de demonstração
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              A autenticação é simulada no front-end. Use qualquer matrícula do
              quartel com uma senha de 4 caracteres ou mais — por exemplo{" "}
              <button
                type="button"
                className="font-semibold text-primary underline underline-offset-2"
                onClick={() => {
                  setIdentificador(BOMBEIROS[0].matricula);
                  setSenha("123456");
                }}
              >
                {BOMBEIROS[0].matricula} / 123456
              </button>
              .
            </p>
          </div> : <p className="mt-4 text-sm text-muted-foreground">
            Use a conta de teste fornecida pelo grupo. Plantonistas abrem e acompanham ocorrências; bombeiros preenchem o relatório final.
          </p>}
        </div>
      </main>
    </div>
  );
}
