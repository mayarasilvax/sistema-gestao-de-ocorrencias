"use client";

import { cn } from "@/lib/utils";

/** Conteúdo do tooltip, com a mesma aparência em todos os gráficos. */
export function DicaGrafico({
  titulo,
  itens,
  className,
}: {
  titulo: string;
  itens: { cor: string; rotulo: string; valor: string }[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-md",
        className,
      )}
    >
      <p className="font-semibold text-popover-foreground">{titulo}</p>
      <ul className="mt-1.5 space-y-1">
        {itens.map((item) => (
          <li key={item.rotulo} className="flex items-center gap-2">
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ background: item.cor }}
              aria-hidden
            />
            {/* O texto usa tokens de tinta; a identidade vem do ponto colorido. */}
            <span className="text-muted-foreground">{item.rotulo}</span>
            <span className="ml-auto tabular font-semibold text-popover-foreground">
              {item.valor}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Legenda própria — o rótulo sempre acompanha a cor, nunca cor sozinha. */
export function LegendaGrafico({
  itens,
  className,
}: {
  itens: { cor: string; rotulo: string }[];
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5", className)}>
      {itens.map((item) => (
        <li
          key={item.rotulo}
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <span
            className="size-2.5 shrink-0 rounded-full"
            style={{ background: item.cor }}
            aria-hidden
          />
          {item.rotulo}
        </li>
      ))}
    </ul>
  );
}
