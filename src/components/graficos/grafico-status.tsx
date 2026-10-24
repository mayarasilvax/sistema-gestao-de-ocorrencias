"use client";

import { TabelaDados } from "./tabela-dados";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { StatusOcorrencia } from "@/lib/domain/types";
import type { ContagemRotulada } from "@/lib/api/contratos";
import { DicaGrafico } from "./dica-grafico";

/**
 * Distribuição por status.
 *
 * Usa a paleta de status (estado reservado), não a categórica — e cada fatia
 * vem acompanhada de rótulo e valor, de modo que a identidade nunca dependa
 * só da cor.
 */

const CORES: Record<string, string> = {
  EM_ANDAMENTO: "var(--grafico-andamento)",
  AGUARDANDO_RELATORIO: "var(--grafico-aguardando)",
  CONCLUIDA: "var(--grafico-concluida)",
};

interface PropsDica {
  active?: boolean;
  payload?: { payload: ContagemRotulada }[];
}

function Dica({ active, payload }: PropsDica) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;
  return (
    <DicaGrafico
      titulo={item.label}
      itens={[
        {
          cor: CORES[item.chave] ?? "var(--grafico-serie-1)",
          rotulo: "Ocorrências",
          valor: String(item.total),
        },
      ]}
    />
  );
}

export function GraficoStatus({ dados }: { dados: ContagemRotulada[] }) {
  const total = dados.reduce((soma, item) => soma + item.total, 0);

  if (total === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Nenhuma ocorrência registrada no período.
      </p>
    );
  }

  return (
    <>
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div aria-hidden="true" className="relative h-52 w-full sm:w-52 sm:shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart accessibilityLayer={false}>
            <Pie
              data={dados}
              dataKey="total"
              nameKey="label"
              innerRadius="62%"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              /* Separação entre fatias feita por vão na cor da superfície. */
              stroke="var(--card)"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {dados.map((item) => (
                <Cell
                  key={item.chave}
                  fill={CORES[item.chave] ?? "var(--grafico-serie-1)"}
                />
              ))}
            </Pie>
            <Tooltip content={<Dica />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Número central: total do período. */}
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="text-center">
            <p className="text-2xl font-semibold tracking-tight text-foreground">
              {total}
            </p>
            <p className="text-[11px] text-muted-foreground">no total</p>
          </div>
        </div>
      </div>

      {/* Lista com rótulo, valor e participação — também serve de tabela. */}
      <ul className="flex-1 space-y-2.5">
        {dados.map((item) => (
          <li key={item.chave} className="flex items-center gap-2.5 text-sm">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: CORES[item.chave as StatusOcorrencia] }}
              aria-hidden
            />
            <span className="min-w-0 truncate text-muted-foreground">
              {item.label}
            </span>
            <span className="ml-auto tabular font-semibold text-foreground">
              {item.total}
            </span>
            <span className="tabular w-12 text-right text-xs text-muted-foreground">
              {Math.round((item.total / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
      <TabelaDados titulo="Ocorrências por status" colunas={["Status", "Ocorrências"]} linhas={dados.map(d => [d.label, d.total])} />
    </>
  );
}
