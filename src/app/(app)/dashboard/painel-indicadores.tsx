"use client";

import {
  Activity,
  CalendarDays,
  ClipboardList,
  Flame,
  HeartCrack,
  ShieldAlert,
  Timer,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CartaoSecao } from "@/components/comuns/cartao-secao";
import { CartaoIndicador } from "@/components/graficos/cartao-indicador";
import { GraficoBarras } from "@/components/graficos/grafico-barras";
import { GraficoSerieDiaria } from "@/components/graficos/grafico-serie-diaria";
import { GraficoStatus } from "@/components/graficos/grafico-status";
import { useRecurso } from "@/lib/hooks/use-recurso";
import { api } from "@/lib/api/client";
import { formatarDuracao } from "@/components/comuns/formatadores";

export function PainelIndicadores() {
  const { dados, carregando, erro } = useRecurso(
    () => api.obterDashboard(),
    [],
  );

  if (erro) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{erro}</AlertDescription>
      </Alert>
    );
  }

  const indicadores = dados
    ? [
        {
          rotulo: "Em andamento",
          valor: dados.totais.emAndamento,
          apoio: "Guarnições empenhadas",
          icone: Flame,
          cor: "var(--grafico-andamento)",
        },
        {
          rotulo: "Aguardando relatório",
          valor: dados.totais.aguardandoRelatorio,
          apoio: "Fichas a fechar",
          icone: ClipboardList,
          cor: "var(--grafico-aguardando)",
        },
        {
          rotulo: "Concluídas",
          valor: dados.totais.concluidas,
          apoio: "Com APH validado",
          icone: Activity,
          cor: "var(--grafico-concluida)",
        },
        {
          rotulo: "Registradas no mês",
          valor: dados.totais.noMes,
          apoio: "Desde o dia 1º",
          icone: CalendarDays,
          cor: "var(--grafico-serie-2)",
        },
        {
          rotulo: "Tempo médio de resposta",
          valor: formatarDuracao(dados.tempoMedioRespostaMin),
          apoio: "Abertura até chegada ao local",
          icone: Timer,
          cor: "var(--grafico-serie-1)",
        },
        {
          rotulo: "Empenho médio",
          valor: formatarDuracao(dados.tempoMedioEmpenhoMin),
          apoio: "Abertura até regresso ao quartel",
          icone: Timer,
          cor: "var(--grafico-serie-1)",
        },
        {
          rotulo: "Com registro de óbito",
          valor: dados.totais.comObito,
          apoio: "Fichas com vítima fatal",
          icone: HeartCrack,
          cor: "var(--grafico-serie-1)",
        },
        {
          rotulo: "Com apoio policial",
          valor: dados.totais.comApoioPolicial,
          apoio: "Acionamento da PM ou Polícia Civil",
          icone: ShieldAlert,
          cor: "var(--grafico-serie-2)",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 tabIndex={-1} className="text-2xl font-bold tracking-tight text-foreground">
          Dashboard operacional
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Panorama das ocorrências registradas, tempos de atendimento e
          distribuição por natureza e território.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {carregando || !dados
          ? Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-[116px] rounded-md" />
            ))
          : indicadores.map((indicador) => (
              <CartaoIndicador key={indicador.rotulo} {...indicador} />
            ))}
      </div>

      <CartaoSecao
        titulo="Abertas e concluídas por dia"
        descricao="Série dos últimos 30 dias, com as duas curvas no mesmo eixo."
      >
        {carregando || !dados ? (
          <Skeleton className="h-60 rounded-md" />
        ) : (
          <GraficoSerieDiaria dados={dados.porDia} />
        )}
      </CartaoSecao>

      <div className="grid gap-6 lg:grid-cols-2">
        <CartaoSecao
          titulo="Distribuição por status"
          descricao="Proporção entre as três fases do ciclo da ficha."
        >
          {carregando || !dados ? (
            <Skeleton className="h-52 rounded-md" />
          ) : (
            <GraficoStatus dados={dados.porStatus} />
          )}
        </CartaoSecao>

        <CartaoSecao
          titulo="Origem do chamado"
          descricao="Por onde as solicitações chegam ao quartel."
        >
          {carregando || !dados ? (
            <Skeleton className="h-52 rounded-md" />
          ) : (
            <GraficoBarras titulo="Origem do chamado" dados={dados.porOrigem} larguraRotulo={120} />
          )}
        </CartaoSecao>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <CartaoSecao
          titulo="Ocorrências por natureza"
          descricao="Tipos de atendimento mais frequentes no período."
        >
          {carregando || !dados ? (
            <Skeleton className="h-80 rounded-md" />
          ) : (
            <GraficoBarras titulo="Ocorrências por natureza" dados={dados.porNatureza} larguraRotulo={170} />
          )}
        </CartaoSecao>

        <CartaoSecao
          titulo="Bairros com mais ocorrências"
          descricao="Os seis bairros de maior demanda."
        >
          {carregando || !dados ? (
            <Skeleton className="h-80 rounded-md" />
          ) : (
            <GraficoBarras titulo="Bairros com mais ocorrências" dados={dados.porBairro} larguraRotulo={130} />
          )}
        </CartaoSecao>
      </div>
    </div>
  );
}
