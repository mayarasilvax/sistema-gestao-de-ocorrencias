import { cn } from "@/lib/utils";
import { STATUS_LABEL } from "@/lib/domain/catalogos";
import type { StatusOcorrencia } from "@/lib/domain/types";

const ESTILOS: Record<StatusOcorrencia, string> = {
  EM_ANDAMENTO:
    "bg-status-andamento-suave text-status-andamento ring-status-andamento/25",
  AGUARDANDO_RELATORIO:
    "bg-status-aguardando-suave text-status-aguardando ring-status-aguardando/25",
  CONCLUIDA:
    "bg-status-concluida-suave text-status-concluida ring-status-concluida/25",
};

export function SeloStatus({
  status,
  className,
}: {
  status: StatusOcorrencia;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ring-1 ring-inset",
        ESTILOS[status],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  );
}
