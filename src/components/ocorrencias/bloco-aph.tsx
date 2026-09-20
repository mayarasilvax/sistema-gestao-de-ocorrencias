import { ESTADO_VITIMA_LABEL } from "@/lib/domain/catalogos";
import type { AtendimentoAPH } from "@/lib/domain/types";
import { formatarDataHora } from "@/components/comuns/formatadores";
import { cn } from "@/lib/utils";

/** Leitura do preenchimento final de uma ficha já concluída. */
export function BlocoAph({ aph }: { aph: AtendimentoAPH }) {
  const respostas = [
    { rotulo: "Houve vítimas?", valor: aph.houveVitimas, grave: false },
    { rotulo: "Houve óbito?", valor: aph.houveObito, grave: true },
    {
      rotulo: "Encaminhamento hospitalar?",
      valor: aph.houveEncaminhamentoHospitalar,
      grave: false,
    },
    { rotulo: "Apoio de outros órgãos?", valor: aph.houveApoioExterno, grave: false },
  ];

  return (
    <div className="space-y-6">
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {respostas.map((resposta) => (
          <div
            key={resposta.rotulo}
            className="rounded-md border border-border p-3"
          >
            <dt className="text-xs text-muted-foreground">{resposta.rotulo}</dt>
            <dd
              className={cn(
                "mt-1 text-sm font-semibold",
                resposta.valor && resposta.grave
                  ? "text-destructive"
                  : "text-foreground",
              )}
            >
              {resposta.valor ? "Sim" : "Não"}
            </dd>
          </div>
        ))}
      </dl>

      {aph.vitimas.length > 0 ? (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">
            Vítimas atendidas
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2 pr-3 font-semibold">Identificação</th>
                  <th className="pb-2 pr-3 font-semibold">Idade</th>
                  <th className="pb-2 pr-3 font-semibold">Estado</th>
                  <th className="pb-2 font-semibold">Hospital</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {aph.vitimas.map((vitima) => (
                  <tr key={vitima.id}>
                    <td className="py-2 pr-3 text-foreground">
                      {vitima.nome ?? "Não identificada"}
                    </td>
                    <td className="tabular py-2 pr-3 text-muted-foreground">
                      {vitima.idade ?? "—"}
                    </td>
                    <td
                      className={cn(
                        "py-2 pr-3 font-medium",
                        vitima.estado === "OBITO"
                          ? "text-destructive"
                          : "text-foreground",
                      )}
                    >
                      {ESTADO_VITIMA_LABEL[vitima.estado]}
                    </td>
                    <td className="py-2 text-muted-foreground">
                      {vitima.hospitalDestino ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">
            Órgãos de apoio
          </h3>
          {aph.orgaosApoio.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {aph.orgaosApoio.map((orgao) => (
                <li
                  key={orgao}
                  className="rounded-full bg-muted px-2.5 py-1 text-xs text-foreground"
                >
                  {orgao}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Sem apoio de outros órgãos.
            </p>
          )}
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">
            Materiais utilizados
          </h3>
          {aph.materiaisUtilizados.length > 0 ? (
            <ul className="space-y-1 text-sm">
              {aph.materiaisUtilizados.map((material) => (
                <li key={material.id} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate text-foreground">
                    {material.nome}
                  </span>
                  <span className="tabular shrink-0 text-muted-foreground">
                    {material.quantidade} {material.unidade}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum material utilizado.
            </p>
          )}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">
          Relato final
        </h3>
        <p className="whitespace-pre-wrap rounded-md bg-muted p-4 text-sm leading-relaxed text-foreground">
          {aph.relatoFinal}
        </p>
        <p className="tabular mt-2 text-xs text-muted-foreground">
          Assinado por {aph.responsavelNome} ({aph.responsavelMatricula}) em{" "}
          {formatarDataHora(aph.assinadoEm)}.
        </p>
      </div>
    </div>
  );
}
