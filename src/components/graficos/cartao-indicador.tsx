import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Stat tile: rótulo em caixa de frase, valor em destaque e um apoio opcional.
 * O número usa figuras proporcionais (sem `tabular`), que é o correto para
 * valores grandes isolados — `tabular` fica reservado às colunas de tabela.
 */
export function CartaoIndicador({
  rotulo,
  valor,
  apoio,
  icone: Icone,
  cor = "var(--grafico-serie-1)",
  href,
  className,
}: {
  rotulo: string;
  valor: string | number;
  apoio?: string;
  icone?: LucideIcon;
  cor?: string;
  href?: string;
  className?: string;
}) {
  const conteudo = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{rotulo}</p>
        {Icone ? (
          <span
            className="grid size-8 shrink-0 place-items-center rounded-md"
            style={{ background: `color-mix(in oklab, ${cor} 14%, transparent)` }}
          >
            <Icone className="size-4" style={{ color: cor }} aria-hidden />
          </span>
        ) : null}
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
        {valor}
      </p>
      {apoio ? (
        <p className="mt-1 text-xs text-muted-foreground">{apoio}</p>
      ) : null}
    </>
  );

  const classe = cn(
    "rounded-md border border-border bg-card p-4 shadow-sm",
    href && "transition-colors hover:border-primary/40 hover:bg-accent/40",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={cn(classe, "block")}>
        {conteudo}
      </Link>
    );
  }

  return <div className={classe}>{conteudo}</div>;
}
