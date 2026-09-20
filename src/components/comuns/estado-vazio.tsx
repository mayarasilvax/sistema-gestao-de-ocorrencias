import type { LucideIcon } from "lucide-react";

/** Mensagem padrão para listas e buscas sem resultado. */
export function EstadoVazio({
  icone: Icone,
  titulo,
  descricao,
  acao,
}: {
  icone: LucideIcon;
  titulo: string;
  descricao?: string;
  acao?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border px-6 py-12 text-center">
      <Icone className="size-7 text-muted-foreground/70" aria-hidden />
      <p className="text-sm font-semibold text-foreground">{titulo}</p>
      {descricao ? (
        <p className="max-w-sm text-sm text-muted-foreground">{descricao}</p>
      ) : null}
      {acao ? <div className="mt-2">{acao}</div> : null}
    </div>
  );
}
