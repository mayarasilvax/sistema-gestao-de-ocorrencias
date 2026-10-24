"use client";

import { useState } from "react";
import Link from "next/link";
import { FileSearch, Loader2, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CartaoSecao } from "@/components/comuns/cartao-secao";
import { EstadoVazio } from "@/components/comuns/estado-vazio";
import { SeloStatus } from "@/components/comuns/selo-status";
import { useRecurso } from "@/lib/hooks/use-recurso";
import { api } from "@/lib/api/client";
import {
  BAIRROS,
  NATUREZA_LABEL,
  STATUS_LABEL,
} from "@/lib/domain/catalogos";
import type { FiltrosOcorrencias } from "@/lib/api/contratos";
import type { NaturezaOcorrencia, StatusOcorrencia } from "@/lib/domain/types";
import { formatarData, formatarEndereco } from "@/components/comuns/formatadores";

const FILTROS_INICIAIS: FiltrosOcorrencias = {
  q: "",
  status: undefined,
  natureza: undefined,
  bairro: "",
  de: "",
  ate: "",
  comObito: false,
  comApoioPolicial: false,
  porPagina: 50,
};

export function ConsultaAvancada() {
  // `rascunho` é o que está nos campos; `aplicados` é o que foi submetido.
  const [rascunho, setRascunho] = useState<FiltrosOcorrencias>(FILTROS_INICIAIS);
  const [aplicados, setAplicados] = useState<FiltrosOcorrencias>(FILTROS_INICIAIS);

  const resultado = useRecurso(
    () => api.listarOcorrencias(aplicados),
    [aplicados],
  );

  function definir<C extends keyof FiltrosOcorrencias>(
    campo: C,
    valor: FiltrosOcorrencias[C],
  ) {
    setRascunho((atual) => ({ ...atual, [campo]: valor }));
  }

  function limpar() {
    setRascunho(FILTROS_INICIAIS);
    setAplicados(FILTROS_INICIAIS);
  }

  const classeSelect =
    "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40";

  return (
    <div className="space-y-6">
      <div>
        <h1 tabIndex={-1} className="text-2xl font-bold tracking-tight text-foreground">
          Consulta de ocorrências
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pesquise por protocolo, intervalo de datas, bairro, presença de
          polícia ou registro de óbito.
        </p>
      </div>

      <CartaoSecao titulo="Busca avançada">
        <form
          onSubmit={(evento) => {
            evento.preventDefault();
            setAplicados({ ...rascunho });
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="q">Número da ocorrência ou palavra-chave</Label>
            <div className="flex gap-2">
              <Input
                id="q"
                placeholder="Ex.: 2026-09-0001, incêndio, Jardim América…"
                value={rascunho.q ?? ""}
                onChange={(e) => definir("q", e.target.value)}
              />
              {/* Botão escuro, como no mockup. */}
              <Button type="submit" variant="secondary" className="px-5">
                <Search className="size-4" aria-hidden />
                Buscar
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <select
                id="status"
                className={classeSelect}
                value={rascunho.status ?? ""}
                onChange={(e) =>
                  definir(
                    "status",
                    (e.target.value || undefined) as StatusOcorrencia | undefined,
                  )
                }
              >
                <option value="">Todos</option>
                {Object.entries(STATUS_LABEL).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="natureza">Natureza</Label>
              <select
                id="natureza"
                className={classeSelect}
                value={rascunho.natureza ?? ""}
                onChange={(e) =>
                  definir(
                    "natureza",
                    (e.target.value || undefined) as
                      | NaturezaOcorrencia
                      | undefined,
                  )
                }
              >
                <option value="">Todas</option>
                {Object.entries(NATUREZA_LABEL).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bairro">Bairro</Label>
              <select
                id="bairro"
                className={classeSelect}
                value={rascunho.bairro ?? ""}
                onChange={(e) => definir("bairro", e.target.value)}
              >
                <option value="">Todos</option>
                {BAIRROS.map((bairro) => (
                  <option key={bairro} value={bairro}>
                    {bairro}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="de">Data inicial</Label>
              <Input
                id="de"
                type="date"
                value={rascunho.de ?? ""}
                onChange={(e) => definir("de", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="ate">Data final</Label>
              <Input
                id="ate"
                type="date"
                value={rascunho.ate ?? ""}
                onChange={(e) => definir("ate", e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 border-t border-border pt-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
              <Checkbox
                checked={rascunho.comObito ?? false}
                onCheckedChange={(v) => definir("comObito", v === true)}
              />
              Somente com registro de óbito
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
              <Checkbox
                checked={rascunho.comApoioPolicial ?? false}
                onCheckedChange={(v) => definir("comApoioPolicial", v === true)}
              />
              Somente com apoio policial
            </label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={limpar}
              className="ml-auto"
            >
              <RotateCcw className="size-4" aria-hidden />
              Limpar filtros
            </Button>
          </div>
        </form>
      </CartaoSecao>

      {resultado.erro ? (
        <Alert variant="destructive">
          <AlertDescription>{resultado.erro}</AlertDescription>
        </Alert>
      ) : null}

      <CartaoSecao
        titulo="Resultados"
        descricao={
          resultado.dados
            ? `${resultado.dados.total} ocorrência${resultado.dados.total === 1 ? "" : "s"} encontrada${resultado.dados.total === 1 ? "" : "s"}.`
            : undefined
        }
      >
        <p role="status" aria-live="polite" className="sr-only">{resultado.carregando ? "Buscando ocorrências." : `${resultado.dados?.total ?? 0} ocorrências encontradas.`}</p>
        {resultado.carregando ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Buscando…
          </div>
        ) : !resultado.dados || resultado.dados.dados.length === 0 ? (
          <EstadoVazio
            icone={FileSearch}
            titulo="Nenhuma ocorrência encontrada"
            descricao="Ajuste os filtros ou limpe a busca para ver todos os registros."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <caption className="sr-only">Ocorrências encontradas</caption>
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="pb-2.5 pr-4 font-semibold">Protocolo</th>
                  <th scope="col" className="pb-2.5 pr-4 font-semibold">Data</th>
                  <th scope="col" className="pb-2.5 pr-4 font-semibold">Ocorrência</th>
                  <th scope="col" className="pb-2.5 pr-4 font-semibold">Local</th>
                  <th scope="col" className="pb-2.5 pr-4 font-semibold">Status</th>
                  <th scope="col" className="pb-2.5 font-semibold">Ficha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {resultado.dados.dados.map((ocorrencia) => (
                  <tr key={ocorrencia.id} className="hover:bg-muted/50">
                    <td className="tabular py-3 pr-4 font-semibold text-primary">
                      {ocorrencia.numero}
                    </td>
                    <td className="tabular py-3 pr-4 text-muted-foreground">
                      {formatarData(ocorrencia.marcadores.abertura)}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="block font-medium text-foreground">
                        {ocorrencia.titulo}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {NATUREZA_LABEL[ocorrencia.natureza]}
                        {ocorrencia.aph?.houveObito ? (
                          <span className="ml-1.5 font-semibold text-destructive">
                            · com óbito
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {formatarEndereco(ocorrencia.endereco)}
                    </td>
                    <td className="py-3 pr-4">
                      <SeloStatus status={ocorrencia.status} />
                    </td>
                    <td className="py-3">
                      <Link
                        href={`/ocorrencias/${ocorrencia.numero}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        Abrir
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CartaoSecao>
    </div>
  );
}
