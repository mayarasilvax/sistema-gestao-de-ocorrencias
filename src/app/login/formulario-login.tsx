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
import { ErroApi } from "@/lib/api/contratos";

export function FormularioLogin() {
  const router = useRouter();
  const { usuario, carregando, entrar } = useSessao();

  const [identificador, setIdentificador] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Quem já tem sessão válida não precisa ver esta tela.
  useEffect(() => {
    if (!carregando && usuario) router.replace("/");
  }, [carregando, usuario, router]);

  async function aoEnviar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(identificador, senha);
      router.replace("/");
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
            <span className="block truncate text-lg font-bold tracking-tight sm:text-xl">
              CORPO DE BOMBEIROS
            </span>
            <span className="block truncate text-[11px] text-primary-foreground/80 sm:text-xs">
              Sistema Integrado de Registro e Consulta de Ocorrências
            </span>
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="cartao-secao p-6 sm:p-8">
            <h1 className="titulo-secao mb-1">Identificação do Plantonista</h1>
            <p className="mb-6 mt-3 text-sm text-muted-foreground">
              Informe sua matrícula e senha para iniciar o plantão. Todas as
              ações ficam registradas na trilha de auditoria.
            </p>

            <form onSubmit={aoEnviar} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="identificador">Matrícula ou CPF</Label>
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
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  required
                />
              </div>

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

          <div className="mt-4 rounded-md border border-dashed border-border bg-card/60 p-4">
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
          </div>
        </div>
      </main>
    </div>
  );
}
