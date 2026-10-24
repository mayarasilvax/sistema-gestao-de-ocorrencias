"use client";

import { usePermissao } from "@/components/sessao/guardar-papel";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api/client";
import { ErroApi } from "@/lib/api/contratos";
import { MARCADOR_LABEL, ORDEM_MARCADORES } from "@/lib/domain/catalogos";
import { podeRegistrarMarcador } from "@/lib/domain/regras";
import type { MarcadorTemporal, Ocorrencia } from "@/lib/domain/types";
import { formatarHora } from "@/components/comuns/formatadores";

/**
 * Botões de 1 clique para os horários informados via rádio.
 *
 * A ordem é encadeada: só o próximo marcador pendente fica habilitado, o que
 * impede registrar "chegada ao local" antes da "saída da garagem".
 */
export function BotoesMarcadores({
  ocorrencia,
  aoAtualizar,
  className,
}: {
  ocorrencia: Ocorrencia;
  aoAtualizar: (ocorrencia: Ocorrencia) => void;
  className?: string;
}) {
  const permitido = usePermissao("PLANTONISTA");
  const [enviando, setEnviando] = useState<MarcadorTemporal | null>(null);

  async function registrar(marcador: MarcadorTemporal) {
    setEnviando(marcador);
    try {
      const atualizada = await api.registrarMarcador(ocorrencia.numero, {
        marcador,
      });
      aoAtualizar(atualizada);
      toast.success(`${MARCADOR_LABEL[marcador]} registrada`, {
        description:
          marcador === "chegadaQuartel"
            ? "A ficha passou para aguardando relatório."
            : `Ocorrência ${ocorrencia.numero}`,
      });
    } catch (falha) {
      toast.error(
        falha instanceof ErroApi
          ? falha.message
          : "Não foi possível registrar o horário.",
      );
    } finally {
      setEnviando(null);
    }
  }

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {ORDEM_MARCADORES.map((marcador) => {
        const registradoEm = ocorrencia.marcadores[marcador];
        const habilitado = permitido && podeRegistrarMarcador(ocorrencia, marcador);
        const carregando = enviando === marcador;

        if (registradoEm) {
          return (
            <span
              key={marcador}
              className="inline-flex items-center gap-1.5 rounded-md border border-status-concluida/25 bg-status-concluida-suave px-3 py-2 text-xs font-medium text-status-concluida"
            >
              <Check className="size-3.5" aria-hidden />
              {MARCADOR_LABEL[marcador]}
              <span className="tabular font-semibold">
                {formatarHora(registradoEm)}
              </span>
            </span>
          );
        }

        return (
          <Button
            key={marcador}
            type="button"
            size="sm"
            variant={habilitado ? "default" : "outline"}
            disabled={!habilitado || enviando !== null}
            onClick={() => registrar(marcador)}
            title={
              habilitado
                ? `Registrar ${MARCADOR_LABEL[marcador].toLowerCase()}`
                : permitido ? "Registre o marcador anterior primeiro" : "Somente o Plantonista registra horários"
            }
          >
            {carregando ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : null}
            {MARCADOR_LABEL[marcador]}
          </Button>
        );
      })}
    </div>
  );
}
