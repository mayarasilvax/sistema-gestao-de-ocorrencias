"use client";

import { TabelaDados } from "./tabela-dados";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SerieDiaria } from "@/lib/api/contratos";
import { formatarDiaMes } from "@/components/comuns/formatadores";
import { DicaGrafico, LegendaGrafico } from "./dica-grafico";

/**
 * Abertas x concluídas por dia.
 *
 * Aqui existem duas séries de verdade, então entram duas cores validadas e uma
 * legenda. Um único eixo Y para as duas — as grandezas são comparáveis.
 */

const SERIES = [
  { chave: "abertas", rotulo: "Abertas", cor: "var(--grafico-serie-1)" },
  { chave: "concluidas", rotulo: "Concluídas", cor: "var(--grafico-serie-2)" },
] as const;

interface PropsDica {
  active?: boolean;
  label?: string;
  payload?: { dataKey: string; value: number }[];
}

function Dica({ active, label, payload }: PropsDica) {
  if (!active || !payload?.length || !label) return null;
  return (
    <DicaGrafico
      titulo={formatarDiaMes(label)}
      itens={SERIES.map((serie) => ({
        cor: serie.cor,
        rotulo: serie.rotulo,
        valor: String(
          payload.find((p) => p.dataKey === serie.chave)?.value ?? 0,
        ),
      }))}
    />
  );
}

export function GraficoSerieDiaria({ dados }: { dados: SerieDiaria[] }) {
  return (
    <>
    <div>
      <LegendaGrafico
        className="mb-4"
        itens={SERIES.map((s) => ({ cor: s.cor, rotulo: s.rotulo }))}
      />
      <div aria-hidden="true" className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart accessibilityLayer={false}
            data={dados}
            margin={{ top: 8, right: 12, bottom: 0, left: -20 }}
          >
            <CartesianGrid
              vertical={false}
              stroke="var(--grafico-grade)"
              strokeWidth={1}
            />
            <XAxis
              dataKey="data"
              tickFormatter={formatarDiaMes}
              tickLine={false}
              axisLine={{ stroke: "var(--grafico-grade)" }}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              minTickGap={24}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              width={44}
            />
            <Tooltip
              content={<Dica />}
              cursor={{ stroke: "var(--grafico-grade)", strokeWidth: 1 }}
            />
            {SERIES.map((serie) => (
              <Line
                key={serie.chave}
                type="monotone"
                dataKey={serie.chave}
                name={serie.rotulo}
                stroke={serie.cor}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={false}
                /* Anel na cor da superfície mantém o ponto legível no cruzamento. */
                activeDot={{
                  r: 4,
                  stroke: "var(--card)",
                  strokeWidth: 2,
                  fill: serie.cor,
                }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
      <TabelaDados titulo="Ocorrências por dia" colunas={["Data", "Abertas", "Concluídas"]} linhas={dados.map(d => [new Date(d.data + "T12:00:00").toLocaleDateString("pt-BR"), d.abertas, d.concluidas])} />
    </>
  );
}
