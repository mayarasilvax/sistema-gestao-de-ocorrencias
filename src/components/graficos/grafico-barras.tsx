"use client";

import { TabelaDados } from "./tabela-dados";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ContagemRotulada } from "@/lib/api/contratos";
import { DicaGrafico } from "./dica-grafico";

/**
 * Barras horizontais de série única (contagem por natureza, bairro, origem).
 *
 * São categorias nominais: trocar a ordem não muda o significado, então todas
 * as barras usam a MESMA cor. Colorir cada barra de um tom diferente gastaria
 * o canal de identidade para recodificar o que o comprimento já mostra.
 */

const COR = "var(--grafico-serie-1)";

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
      itens={[{ cor: COR, rotulo: "Ocorrências", valor: String(item.total) }]}
    />
  );
}

export function GraficoBarras({
  dados,
  titulo = "Distribuição de ocorrências",
  alturaPorItem = 34,
  larguraRotulo = 150,
}: {
  dados: ContagemRotulada[];
  titulo?: string;
  alturaPorItem?: number;
  larguraRotulo?: number;
}) {
  if (dados.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Sem dados para exibir.
      </p>
    );
  }

  const maximo = Math.max(...dados.map((d) => d.total));

  return (
    <>
    <div aria-hidden="true" style={{ height: dados.length * alturaPorItem + 28 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart accessibilityLayer={false}
          data={dados}
          layout="vertical"
          margin={{ top: 4, right: 40, bottom: 4, left: 0 }}
          barCategoryGap={8}
        >
          <CartesianGrid
            horizontal={false}
            stroke="var(--grafico-grade)"
            strokeWidth={1}
          />
          <XAxis
            type="number"
            domain={[0, Math.ceil(maximo * 1.1)]}
            hide
          />
          <YAxis
            type="category"
            dataKey="label"
            width={larguraRotulo}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          />
          <Tooltip content={<Dica />} cursor={{ fill: "var(--muted)" }} />
          <Bar
            dataKey="total"
            /* Ponta arredondada no fim do dado, reta na linha de base. */
            radius={[0, 4, 4, 0]}
            maxBarSize={20}
            isAnimationActive={false}
          >
            {dados.map((item) => (
              <Cell key={item.chave} fill={COR} />
            ))}
            {/* Valor na ponta da barra — dispensa eixo X e gridlines densas. */}
            <LabelList
              dataKey="total"
              position="right"
              offset={8}
              fill="var(--foreground)"
              fontSize={12}
              fontWeight={600}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
      <TabelaDados titulo={titulo} colunas={["Categoria", "Ocorrências"]} linhas={dados.map(d => [d.label, d.total])} />
    </>
  );
}
