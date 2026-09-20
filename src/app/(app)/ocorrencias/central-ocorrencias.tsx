"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, Flame, MapPin, Radio, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CartaoSecao } from "@/components/comuns/cartao-secao";
import { EstadoVazio } from "@/components/comuns/estado-vazio";
import { SeloStatus } from "@/components/comuns/selo-status";
import { BotoesMarcadores } from "@/components/ocorrencias/botoes-marcadores";
import { useRecurso } from "@/lib/hooks/use-recurso";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { NATUREZA_LABEL, ORIGEM_LABEL } from "@/lib/domain/catalogos";
import type { Ocorrencia, StatusOcorrencia } from "@/lib/domain/types";
import {
  formatarDataHora,
  formatarDecorrido,
  formatarEndereco,
} from "@/components/comuns/formatadores";

type Aba = "ATIVAS" | StatusOcorrencia;

const ABAS: { chave: Aba; rotulo: string }[] = [
  { chave: "ATIVAS", rotulo: "Ativas" },
  { chave: "EM_ANDAMENTO", rotulo: "Em andamento" },
  { chave: "AGUARDANDO_RELATORIO", rotulo: "Aguardando relatório" },
  { chave: "CONCLUIDA", rotulo: "Concluídas" },
];

export function CentralOcorrencias() {
  const [aba, setAba] = useState<Aba>("ATIVAS");

  // Busca ampla uma vez só; as abas filtram em memória para trocar sem recarregar.
  const lista = useRecurso(() => api.listarOcorrencias({ porPagina: 200 }), []);

  const porAba = useMemo(() => {
    const todas = lista.dados?.dados ?? [];
    return {
      ATIVAS: todas.filter((o) => o.status !== "CONCLUIDA"),
      EM_ANDAMENTO: todas.filter((o) => o.status === "EM_ANDAMENTO"),
      AGUARDANDO_RELATORIO: todas.filter(
        (o) => o.status === "AGUARDANDO_RELATORIO",
      ),
      CONCLUIDA: todas.filter((o) => o.status === "CONCLUIDA").slice(0, 30),
    } satisfies Record<Aba, Ocorrencia[]>;
  }, [lista.dados]);

  /** Substitui a ocorrência no cache após registrar um marcador. */
  function aoAtualizar(atualizada: Ocorrencia) {
    if (!lista.dados) return;
    lista.definir({
      ...lista.dados,
      dados: lista.dados.dados.map((o) =>
        o.id === atualizada.id ? atualizada : o,
      ),
    });
  }

  const visiveis = porAba[aba];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Central de ocorrências
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Marque os horários informados via rádio com um clique.
          </p>
        </div>
        <Button render={<Link href="/ocorrencias/nova" />}>
          <Flame className="size-4" aria-hidden />
          Nova ocorrência
        </Button>
      </div>

      {lista.erro ? (
        <Alert variant="destructive">
          <AlertDescription>{lista.erro}</AlertDescription>
        </Alert>
      ) : null}

      <div
        role="tablist"
        aria-label="Filtrar por status"
        className="flex flex-wrap gap-1 rounded-md border border-border bg-card p-1"
      >
        {ABAS.map((item) => {
          const ativo = aba === item.chave;
          return (
            <button
              key={item.chave}
              role="tab"
              type="button"
              aria-selected={ativo}
              onClick={() => setAba(item.chave)}
              className={cn(
                "rounded-sm px-3 py-1.5 text-sm font-medium transition-colors",
                ativo
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              {item.rotulo}
              {!lista.carregando ? (
                <span className="tabular ml-1.5 text-xs opacity-75">
                  {porAba[item.chave].length}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {lista.carregando ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-48 rounded-md" />
          ))}
        </div>
      ) : visiveis.length === 0 ? (
        <EstadoVazio
          icone={Radio}
          titulo="Nenhuma ocorrência nesta aba"
          descricao="Assim que um chamado for registrado ele aparece aqui."
          acao={
            <Button
              variant="outline"
              render={<Link href="/ocorrencias/nova" />}
            >
              Abrir nova ocorrência
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {visiveis.map((ocorrencia) => (
            <CartaoSecao key={ocorrencia.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/ocorrencias/${ocorrencia.numero}`}
                      className="tabular text-sm font-bold text-primary hover:underline"
                    >
                      {ocorrencia.numero}
                    </Link>
                    <SeloStatus status={ocorrencia.status} />
                  </div>
                  <h2 className="mt-1.5 text-lg font-semibold text-foreground">
                    {ocorrencia.titulo}
                  </h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {NATUREZA_LABEL[ocorrencia.natureza]} · Chamado via{" "}
                    {ORIGEM_LABEL[ocorrencia.origem]}
                  </p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p className="tabular">
                    Aberta em {formatarDataHora(ocorrencia.marcadores.abertura)}
                  </p>
                  {ocorrencia.status !== "CONCLUIDA" ? (
                    <p className="tabular mt-0.5 font-semibold text-foreground">
                      há {formatarDecorrido(ocorrencia.marcadores.abertura)}
                    </p>
                  ) : null}
                </div>
              </div>

              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div className="flex gap-2">
                  <MapPin
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                  <div>
                    <dt className="sr-only">Endereço</dt>
                    <dd className="text-foreground">
                      {formatarEndereco(ocorrencia.endereco)}
                    </dd>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Truck
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                  <div>
                    <dt className="sr-only">Viaturas e guarnição</dt>
                    <dd className="text-foreground">
                      {ocorrencia.viaturas.map((v) => v.prefixo).join(", ") ||
                        "—"}
                      <span className="text-muted-foreground">
                        {" "}
                        · {ocorrencia.equipe.length} bombeiro
                        {ocorrencia.equipe.length === 1 ? "" : "s"}
                      </span>
                    </dd>
                  </div>
                </div>
              </dl>

              <div className="mt-5 border-t border-border pt-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Marcadores temporais
                </p>
                <BotoesMarcadores
                  ocorrencia={ocorrencia}
                  aoAtualizar={aoAtualizar}
                />
              </div>

              {ocorrencia.status === "AGUARDANDO_RELATORIO" ? (
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-md border border-status-aguardando/25 bg-status-aguardando-suave p-3">
                  <ClipboardList
                    className="size-4 shrink-0 text-status-aguardando"
                    aria-hidden
                  />
                  <p className="min-w-0 flex-1 text-sm text-status-aguardando">
                    A guarnição regressou. O preenchimento final é obrigatório
                    para concluir a ficha.
                  </p>
                  <Button
                    size="sm"
                    render={
                      <Link
                        href={`/ocorrencias/${ocorrencia.numero}/fechamento`}
                      />
                    }
                  >
                    Preencher relatório
                  </Button>
                </div>
              ) : null}
            </CartaoSecao>
          ))}
        </div>
      )}
    </div>
  );
}
