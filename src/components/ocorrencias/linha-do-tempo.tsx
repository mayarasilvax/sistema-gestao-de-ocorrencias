import { cn } from "@/lib/utils";
import { MARCADOR_LABEL, ORDEM_MARCADORES } from "@/lib/domain/catalogos";
import type { Ocorrencia } from "@/lib/domain/types";
import { formatarDataHora } from "@/components/comuns/formatadores";

/** Sequência dos horários de rádio, da abertura ao regresso ao quartel. */
export function LinhaDoTempo({ ocorrencia }: { ocorrencia: Ocorrencia }) {
  const etapas = [
    { chave: "abertura", rotulo: "Abertura do chamado", instante: ocorrencia.marcadores.abertura },
    ...ORDEM_MARCADORES.map((marcador) => ({
      chave: marcador,
      rotulo: MARCADOR_LABEL[marcador],
      instante: ocorrencia.marcadores[marcador],
    })),
  ];

  return (
    <ol className="relative space-y-0">
      {etapas.map((etapa, indice) => {
        const registrado = Boolean(etapa.instante);
        const ultimo = indice === etapas.length - 1;

        return (
          <li key={etapa.chave} className="relative flex gap-4 pb-6 last:pb-0">
            {/* Trilho vertical ligando as etapas. */}
            {!ultimo ? (
              <span
                aria-hidden
                className={cn(
                  "absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-0.5",
                  registrado ? "bg-primary/30" : "bg-border",
                )}
              />
            ) : null}

            <span
              aria-hidden
              className={cn(
                "relative z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2",
                registrado
                  ? "border-primary bg-primary"
                  : "border-border bg-card",
              )}
            >
              <span
                className={cn(
                  "size-2 rounded-full",
                  registrado ? "bg-primary-foreground" : "bg-border",
                )}
              />
            </span>

            <div className="min-w-0 pt-0.5">
              <p
                className={cn(
                  "text-sm font-semibold",
                  registrado ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {etapa.rotulo}
              </p>
              <p className="tabular text-xs text-muted-foreground">
                {registrado ? formatarDataHora(etapa.instante) : "Pendente"}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
