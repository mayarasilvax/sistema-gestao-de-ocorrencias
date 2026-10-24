"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  FileSearch,
  Flame,
  Radio,
  Siren,
  Timer,
} from "lucide-react";
import { CartaoSecao } from "@/components/comuns/cartao-secao";
import { CartaoIndicador } from "@/components/graficos/cartao-indicador";
import { GraficoSerieDiaria } from "@/components/graficos/grafico-serie-diaria";
import { GraficoStatus } from "@/components/graficos/grafico-status";
import { EstadoVazio } from "@/components/comuns/estado-vazio";
import { SeloStatus } from "@/components/comuns/selo-status";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useSessao } from "@/components/sessao/provedor-sessao";
import { useRecurso } from "@/lib/hooks/use-recurso";
import { api } from "@/lib/api/client";
import { NATUREZA_LABEL } from "@/lib/domain/catalogos";
import {
  formatarDecorrido,
  formatarDuracao,
  formatarEndereco,
} from "@/components/comuns/formatadores";

const ATALHOS = [
  {
    href: "/ocorrencias/nova",
    titulo: "Nova ocorrência",
    descricao: "Registrar chamado e despachar a guarnição.",
    icone: Siren,
  },
  {
    href: "/ocorrencias",
    titulo: "Central de ocorrências",
    descricao: "Acompanhar as ativas e marcar horários via rádio.",
    icone: Radio,
  },
  {
    href: "/consulta",
    titulo: "Consultar ocorrências",
    descricao: "Busca avançada por protocolo, data, bairro e óbito.",
    icone: FileSearch,
  },
] as const;

export function ConteudoInicio() {
  const { usuario } = useSessao();
  const dashboard = useRecurso(() => api.obterDashboard(), []);
  const ativas = useRecurso(
    () =>
      api.listarOcorrencias({ status: "EM_ANDAMENTO", porPagina: 5 }),
    [],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 tabIndex={-1} className="text-2xl font-bold tracking-tight text-foreground">
          Bom plantão, {usuario?.patente} {usuario?.nome.split(" ").slice(-1)}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Painel do {usuario?.quartel}. Acompanhe as ocorrências ativas e abra
          novos chamados.
        </p>
      </div>

      {/* Atalhos das três ações principais do plantão. */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ATALHOS.map((atalho) => (
          <Link
            key={atalho.href}
            href={atalho.href}
            className="cartao-secao group flex flex-col p-5 transition-colors hover:bg-accent/40"
          >
            <span className="grid size-10 place-items-center rounded-md bg-accent">
              <atalho.icone className="size-5 text-primary" aria-hidden />
            </span>
            <span className="mt-4 flex items-center gap-1.5 font-semibold text-foreground">
              {atalho.titulo}
              <ArrowRight
                className="size-4 text-primary transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </span>
            <span className="mt-1 text-sm text-muted-foreground">
              {atalho.descricao}
            </span>
          </Link>
        ))}
      </div>

      {dashboard.erro ? (
        <Alert variant="destructive">
          <AlertDescription>{dashboard.erro}</AlertDescription>
        </Alert>
      ) : null}

      {/* Indicadores do plantão. */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {dashboard.carregando || !dashboard.dados
          ? Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-[116px] rounded-md" />
            ))
          : [
              {
                rotulo: "Em andamento",
                valor: dashboard.dados.totais.emAndamento,
                apoio: "Guarnições empenhadas agora",
                icone: Flame,
                cor: "var(--grafico-andamento)",
                href: "/ocorrencias",
              },
              {
                rotulo: "Aguardando relatório",
                valor: dashboard.dados.totais.aguardandoRelatorio,
                apoio: "Fichas pendentes de fechamento",
                icone: ClipboardList,
                cor: "var(--grafico-aguardando)",
                href: "/ocorrencias",
              },
              {
                rotulo: "Concluídas",
                valor: dashboard.dados.totais.concluidas,
                apoio: "Com preenchimento final validado",
                icone: BarChart3,
                cor: "var(--grafico-concluida)",
                href: "/consulta",
              },
              {
                rotulo: "Tempo médio de resposta",
                valor: formatarDuracao(dashboard.dados.tempoMedioRespostaMin),
                apoio: "Da abertura até a chegada ao local",
                icone: Timer,
                cor: "var(--grafico-serie-1)",
              },
            ].map((indicador) => (
              <CartaoIndicador key={indicador.rotulo} {...indicador} />
            ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <CartaoSecao
          titulo="Ocorrências por status"
          descricao="Distribuição entre em andamento, aguardando relatório e concluídas."
        >
          {dashboard.carregando || !dashboard.dados ? (
            <Skeleton className="h-52 rounded-md" />
          ) : (
            <GraficoStatus dados={dashboard.dados.porStatus} />
          )}
        </CartaoSecao>

        <CartaoSecao
          titulo="Movimento dos últimos 30 dias"
          descricao="Ocorrências abertas e concluídas por dia."
        >
          {dashboard.carregando || !dashboard.dados ? (
            <Skeleton className="h-60 rounded-md" />
          ) : (
            <GraficoSerieDiaria dados={dashboard.dados.porDia} />
          )}
        </CartaoSecao>
      </div>

      <CartaoSecao
        titulo="Ocorrências em andamento"
        descricao="Guarnições que ainda não regressaram ao quartel."
        acao={
          <Link
            href="/ocorrencias"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Ver central
          </Link>
        }
      >
        {ativas.carregando ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-16 rounded-md" />
            ))}
          </div>
        ) : !ativas.dados || ativas.dados.dados.length === 0 ? (
          <EstadoVazio
            icone={Flame}
            titulo="Nenhuma guarnição na rua"
            descricao="Todas as ocorrências já regressaram ao quartel."
          />
        ) : (
          <ul className="divide-y divide-border">
            {ativas.dados.dados.map((ocorrencia) => (
              <li key={ocorrencia.id}>
                <Link
                  href={`/ocorrencias/${ocorrencia.numero}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 transition-colors hover:bg-muted/50"
                >
                  <span className="tabular text-sm font-semibold text-primary">
                    {ocorrencia.numero}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {ocorrencia.titulo}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {NATUREZA_LABEL[ocorrencia.natureza]} ·{" "}
                      {formatarEndereco(ocorrencia.endereco)}
                    </span>
                  </span>
                  <span className="tabular text-xs text-muted-foreground">
                    há {formatarDecorrido(ocorrencia.marcadores.abertura)}
                  </span>
                  <SeloStatus status={ocorrencia.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CartaoSecao>
    </div>
  );
}
