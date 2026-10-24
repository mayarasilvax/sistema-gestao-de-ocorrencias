"use client";

import {
  ArrowLeft,
  ClipboardList,
  FileText,
  History,
  MapPin,
  Printer,
  Truck,
  Users,
} from "lucide-react";
import { usePermissao } from "@/components/sessao/guardar-papel";
import { Button } from "@/components/ui/button";
import { BotaoLink } from "@/components/comuns/botao-link";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CartaoSecao } from "@/components/comuns/cartao-secao";
import { SeloStatus } from "@/components/comuns/selo-status";
import { BotoesMarcadores } from "@/components/ocorrencias/botoes-marcadores";
import { LinhaDoTempo } from "@/components/ocorrencias/linha-do-tempo";
import { BlocoAph } from "@/components/ocorrencias/bloco-aph";
import { useRecurso } from "@/lib/hooks/use-recurso";
import { api } from "@/lib/api/client";
import {
  ESTADO_VITIMA_LABEL,
  GRAVIDADE_LABEL,
  NATUREZA_LABEL,
  ORIGEM_LABEL,
} from "@/lib/domain/catalogos";
import {
  tempoDeResposta,
  tempoNoLocal,
  tempoTotalEmpenho,
} from "@/lib/domain/regras";
import {
  formatarDataHora,
  formatarDuracao,
  formatarEndereco,
} from "@/components/comuns/formatadores";

export function FichaOcorrencia({ numero }: { numero: string }) {
  const podeFechar = usePermissao("BOMBEIRO");
  const recurso = useRecurso(() => api.obterOcorrencia(numero), [numero]);
  const ocorrencia = recurso.dados;

  if (recurso.carregando) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64 rounded-md" />
        <Skeleton className="h-64 rounded-md" />
        <Skeleton className="h-48 rounded-md" />
      </div>
    );
  }

  if (recurso.erro || !ocorrencia) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">
          <AlertDescription>
            {recurso.erro ?? "Ocorrência não encontrada."}
          </AlertDescription>
        </Alert>
        <BotaoLink variant="outline" href="/ocorrencias">
          <ArrowLeft className="size-4" aria-hidden />
          Voltar para a central
        </BotaoLink>
      </div>
    );
  }

  const tempos = [
    { rotulo: "Tempo de resposta", valor: tempoDeResposta(ocorrencia) },
    { rotulo: "Tempo no local", valor: tempoNoLocal(ocorrencia) },
    { rotulo: "Empenho total", valor: tempoTotalEmpenho(ocorrencia) },
  ];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <BotaoLink variant="ghost" size="sm" href="/ocorrencias">
          <ArrowLeft className="size-4" aria-hidden />
          Central de ocorrências
        </BotaoLink>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            title="Gerar a certidão em PDF pela caixa de impressão do navegador"
          >
            <Printer className="size-4" aria-hidden />
            Gerar PDF / certidão
          </Button>
          {ocorrencia.status === "AGUARDANDO_RELATORIO" && podeFechar ? (
            <BotaoLink
              size="sm"
              href={`/ocorrencias/${ocorrencia.numero}/fechamento`}
            >
              <ClipboardList className="size-4" aria-hidden />
              Preencher relatório final
            </BotaoLink>
          ) : null}
        </div>
      </div>

      <CartaoSecao>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="tabular text-sm font-bold text-primary">
              {ocorrencia.numero}
            </p>
            <h1 tabIndex={-1} className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              {ocorrencia.titulo}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {NATUREZA_LABEL[ocorrencia.natureza]} · Gravidade{" "}
              {GRAVIDADE_LABEL[ocorrencia.gravidade].toLowerCase()} · Chamado
              via {ORIGEM_LABEL[ocorrencia.origem]}
            </p>
          </div>
          <SeloStatus status={ocorrencia.status} />
        </div>

        {ocorrencia.descricaoInicial ? (
          <div className="mt-5 rounded-md bg-muted p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Descrição do chamado
            </p>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {ocorrencia.descricaoInicial}
            </p>
          </div>
        ) : null}

        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div className="flex gap-2.5">
            <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0">
              <dt className="font-semibold text-foreground">Endereço</dt>
              <dd className="text-muted-foreground">
                {formatarEndereco(ocorrencia.endereco)}
                {ocorrencia.endereco.pontoReferencia ? (
                  <span className="block">
                    Referência: {ocorrencia.endereco.pontoReferencia}
                  </span>
                ) : null}
              </dd>
            </div>
          </div>
          <div className="flex gap-2.5">
            <Truck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0">
              <dt className="font-semibold text-foreground">Viaturas</dt>
              <dd className="text-muted-foreground">
                {ocorrencia.viaturas
                  .map((v) => `${v.prefixo} (${v.tipo})`)
                  .join(", ") || "—"}
              </dd>
            </div>
          </div>
          <div className="flex gap-2.5 sm:col-span-2">
            <Users className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0">
              <dt className="font-semibold text-foreground">Guarnição</dt>
              <dd className="text-muted-foreground">
                {ocorrencia.equipe
                  .map((b) => `${b.patente} ${b.nome} (${b.matricula})`)
                  .join(" · ") || "—"}
              </dd>
            </div>
          </div>
        </dl>
      </CartaoSecao>

      <div className="grid gap-6 lg:grid-cols-3">
        <CartaoSecao titulo="Marcadores temporais" className="lg:col-span-2">
          <LinhaDoTempo ocorrencia={ocorrencia} />
          {ocorrencia.status !== "CONCLUIDA" ? (
            <div className="no-print mt-5 border-t border-border pt-4">
              <BotoesMarcadores
                ocorrencia={ocorrencia}
                aoAtualizar={recurso.definir}
              />
            </div>
          ) : null}
        </CartaoSecao>

        <CartaoSecao titulo="Tempos apurados">
          <dl className="space-y-4">
            {tempos.map((tempo) => (
              <div key={tempo.rotulo}>
                <dt className="text-sm text-muted-foreground">
                  {tempo.rotulo}
                </dt>
                <dd className="text-xl font-semibold text-foreground">
                  {formatarDuracao(tempo.valor)}
                </dd>
              </div>
            ))}
          </dl>
        </CartaoSecao>
      </div>

      {ocorrencia.aph ? (
        <CartaoSecao titulo="Preenchimento final e APH">
          <BlocoAph aph={ocorrencia.aph} />
        </CartaoSecao>
      ) : (
        <CartaoSecao titulo="Preenchimento final e APH">
          <div className="flex flex-wrap items-center gap-3 rounded-md border border-dashed border-border p-4">
            <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <p className="min-w-0 flex-1 text-sm text-muted-foreground">
              O relatório final ainda não foi preenchido.{" "}
              {ocorrencia.status === "EM_ANDAMENTO"
                ? "Ele é liberado quando a guarnição regressa ao quartel."
                : "Preencha os campos obrigatórios para concluir a ficha."}
            </p>
            {ocorrencia.status === "AGUARDANDO_RELATORIO" && podeFechar ? (
              <BotaoLink
                size="sm"
                className="no-print"
                href={`/ocorrencias/${ocorrencia.numero}/fechamento`}
              >
                Preencher agora
              </BotaoLink>
            ) : null}
          </div>
        </CartaoSecao>
      )}

      <CartaoSecao
        titulo="Trilha de auditoria"
        descricao="Registro de quem abriu, alterou e fechou esta ficha."
      >
        <ol className="space-y-3">
          {ocorrencia.auditoria.map((registro) => (
            <li key={registro.id} className="flex gap-3 text-sm">
              <History
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <div className="min-w-0">
                <p className="text-foreground">{registro.descricao}</p>
                <p className="tabular text-xs text-muted-foreground">
                  {registro.usuarioNome} ({registro.usuarioMatricula}) ·{" "}
                  {formatarDataHora(registro.registradoEm)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </CartaoSecao>

      {/* Apoio de leitura para a certidão impressa. */}
      {ocorrencia.aph?.vitimas.length ? (
        <div className="hidden print:block">
          <h2 className="titulo-secao">Vítimas</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {ocorrencia.aph.vitimas.map((vitima) => (
              <li key={vitima.id}>
                {vitima.nome ?? "Não identificada"} ·{" "}
                {ESTADO_VITIMA_LABEL[vitima.estado]}
                {vitima.cpf ? ` · CPF: ${vitima.cpf}` : ""}
                {vitima.rg ? ` · RG: ${vitima.rg}` : ""}
                {vitima.hospitalDestino ? ` · ${vitima.hospitalDestino}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
