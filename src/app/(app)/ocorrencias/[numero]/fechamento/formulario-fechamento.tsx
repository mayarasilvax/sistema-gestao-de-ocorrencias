"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BotaoLink } from "@/components/comuns/botao-link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CartaoSecao } from "@/components/comuns/cartao-secao";
import { useRecurso } from "@/lib/hooks/use-recurso";
import { useRascunho } from "@/lib/hooks/use-rascunho";
import { api } from "@/lib/api/client";
import { ErroApi } from "@/lib/api/contratos";
import { cpfValido, validarFechamento } from "@/lib/domain/regras";
import {
  ESTADO_VITIMA_LABEL,
  HOSPITAIS,
  ORGAOS_APOIO,
} from "@/lib/domain/catalogos";
import type { AtendimentoAPH, EstadoVitima, Vitima } from "@/lib/domain/types";
import { useSessao } from "@/components/sessao/provedor-sessao";

const esquema = z.object({
  houveVitimas: z.boolean().nullable(),
  vitimas: z.array(
    z.object({
      id: z.string(),
      estado: z.enum(["ILESA", "FERIDA_LEVE", "FERIDA_GRAVE", "OBITO"]),
      nome: z.string().optional(),
      idade: z.number().optional(),
      cpf: z.string().optional(),
      rg: z.string().optional(),
    }),
  ),
  houveEncaminhamento: z.boolean().nullable(),
  hospitais: z.array(z.string()),
  outroHospital: z.string(),
  houveApoio: z.boolean().nullable(),
  orgaos: z.array(z.string()),
  detalhesApoio: z.record(z.string(), z.string()),
  relato: z.string(),
});
type Dados = z.infer<typeof esquema>;
const INICIAL: Dados = {
  houveVitimas: null,
  vitimas: [],
  houveEncaminhamento: null,
  hospitais: [],
  outroHospital: "",
  houveApoio: null,
  orgaos: [],
  detalhesApoio: {},
  relato: "",
};
const lerDados = (valor: unknown) => {
  const resultado = esquema.safeParse(valor);
  return resultado.success ? resultado.data : null;
};
const focar = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus());

function Pergunta({
  id,
  rotulo,
  valor,
  aoMudar,
  erro,
}: {
  id: string;
  rotulo: string;
  valor: boolean | null;
  aoMudar: (valor: boolean) => void;
  erro?: string;
}) {
  return (
    <fieldset
      className="space-y-2"
      aria-describedby={erro ? `${id}-erro` : undefined}
    >
      <legend className="text-sm font-semibold">{rotulo} (obrigatório)</legend>
      <div className="flex flex-wrap gap-3">
        {[true, false].map((opcao, i) => (
          <label
            key={String(opcao)}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-input px-4 has-checked:border-primary has-checked:bg-accent"
          >
            <input
              id={i === 0 ? id : `${id}-nao`}
              name={id}
              type="radio"
              value={String(opcao)}
              checked={valor === opcao}
              onChange={() => aoMudar(opcao)}
              required
              aria-describedby={erro ? `${id}-erro` : undefined}
            />
            {opcao ? "Sim" : "Não"}
          </label>
        ))}
      </div>
      {erro && (
        <p id={`${id}-erro`} className="text-sm text-destructive">
          {erro}
        </p>
      )}
    </fieldset>
  );
}
function Opcoes({
  id,
  titulo,
  opcoes,
  selecionadas,
  alterar,
  erro,
}: {
  id: string;
  titulo: string;
  opcoes: readonly string[];
  selecionadas: string[];
  alterar: (valor: string) => void;
  erro?: string;
}) {
  return (
    <fieldset
      className="mt-3 space-y-2"
      aria-describedby={erro ? `${id}-erro` : undefined}
    >
      <legend className="font-medium">{titulo}</legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((opcao, i) => (
          <label
            key={opcao}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-input px-3 has-checked:border-primary has-checked:bg-accent"
          >
            <input
              id={i === 0 ? id : `${id}-${i}`}
              type="checkbox"
              checked={selecionadas.includes(opcao)}
              onChange={() => alterar(opcao)}
            />
            {opcao}
          </label>
        ))}
      </div>
      {erro && (
        <p id={`${id}-erro`} className="text-sm text-destructive">
          {erro}
        </p>
      )}
    </fieldset>
  );
}

export function FormularioFechamento({ numero }: { numero: string }) {
  const router = useRouter();
  const { usuario } = useSessao();
  const recurso = useRecurso(() => api.obterOcorrencia(numero), [numero]);
  const [dados, definir, apagar] = useRascunho(
    `fechamento:${usuario?.matricula}:${numero}`,
    INICIAL,
    lerDados,
  );
  const [enviando, setEnviando] = useState(false);
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [tentou, setTentou] = useState(false);
  const [revisando, setRevisando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  function alterar(campos: Partial<Dados>) {
    definir((atual) => ({ ...atual, ...campos }));
    setRevisando(false);
  }
  const rascunho = useMemo<Partial<AtendimentoAPH>>(
    () => ({
      houveVitimas: dados.houveVitimas ?? undefined,
      vitimas: dados.houveVitimas === false ? [] : dados.vitimas,
      houveObito:
        dados.houveVitimas !== false &&
        dados.vitimas.some((v) => v.estado === "OBITO"),
      houveEncaminhamentoHospitalar: dados.houveEncaminhamento ?? undefined,
      hospitaisDestino: dados.houveEncaminhamento
        ? [
            ...new Set([
              ...dados.hospitais,
              ...(dados.outroHospital.trim()
                ? [dados.outroHospital.trim()]
                : []),
            ]),
          ]
        : [],
      houveApoioExterno: dados.houveApoio ?? undefined,
      orgaosApoio: dados.houveApoio
        ? dados.orgaos.map((o) =>
            dados.detalhesApoio[o]?.trim()
              ? `${o} — ${dados.detalhesApoio[o].trim()}`
              : o,
          )
        : [],
      relatoFinal: dados.relato,
      responsavelMatricula: usuario?.matricula ?? "",
      responsavelNome: usuario?.nome ?? "",
    }),
    [dados, usuario],
  );
  const validacao = validarFechamento(rascunho);
  const erro = (campo: string) =>
    tentou
      ? validacao.erros.find((e) => e.campo === campo)?.mensagem
      : undefined;
  function alvo(campo: string, texto: string) {
    if (campo === "idade")
      return `idade-${dados.vitimas.find((v) => v.idade !== undefined && (!Number.isInteger(v.idade) || v.idade < 0 || v.idade > 130))?.id}`;
    if (campo === "vitimas")
      return texto.includes("CPF")
        ? `cpf-${dados.vitimas.find((v) => !cpfValido(v.cpf))?.id}`
        : "adicionar-vitima";
    return (
      (
        {
          houveEncaminhamentoHospitalar: "encaminhamento",
          hospitaisDestino: "outro-hospital",
          houveApoioExterno: "apoio",
          orgaosApoio: "orgaos",
          relatoFinal: "relato",
        } as Record<string, string>
      )[campo] ?? campo
    );
  }
  function atualizarVitima(id: string, campos: Partial<Vitima>) {
    alterar({
      vitimas: dados.vitimas.map((v) =>
        v.id === id ? { ...v, ...campos } : v,
      ),
    });
  }
  function adicionarVitima() {
    const id = crypto.randomUUID();
    alterar({ vitimas: [...dados.vitimas, { id, estado: "FERIDA_LEVE" }] });
    setMensagem(`Vítima ${dados.vitimas.length + 1} adicionada.`);
    focar(`nome-${id}`);
  }
  function removerVitima(id: string, indice: number) {
    const restantes = dados.vitimas.filter((v) => v.id !== id);
    alterar({ vitimas: restantes });
    setMensagem(
      `Vítima ${indice + 1} removida. ${restantes.length} vítimas restantes.`,
    );
    focar(
      restantes[indice]?.id
        ? `nome-${restantes[indice].id}`
        : restantes.length
          ? `nome-${restantes[restantes.length - 1].id}`
          : "adicionar-vitima",
    );
  }
  function alternar(campo: "hospitais" | "orgaos", valor: string) {
    alterar({
      [campo]: dados[campo].includes(valor)
        ? dados[campo].filter((v) => v !== valor)
        : [...dados[campo], valor],
    });
  }
  function revisar(evento: React.FormEvent) {
    evento.preventDefault();
    setTentou(true);
    if (!validacao.valido) {
      focar("pendencias-fechamento");
      return;
    }
    setRevisando(true);
    focar("revisao-fechamento");
  }
  async function concluir() {
    if (!validacao.valido || enviando) return;
    setErroGeral(null);
    setEnviando(true);
    try {
      await api.fecharOcorrencia(numero, rascunho as AtendimentoAPH);
      apagar();
      toast.success(`Ocorrência ${numero} concluída`, {
        description: "A ficha foi assinada e arquivada.",
      });
      router.push(`/ocorrencias/${numero}`);
    } catch (falha) {
      setErroGeral(
        falha instanceof ErroApi
          ? falha.message
          : "Não foi possível concluir a ocorrência.",
      );
      setEnviando(false);
    }
  }
  if (recurso.carregando)
    return (
      <div role="status">
        <span className="sr-only">Carregando relatório.</span>
        <Skeleton className="h-96 rounded-md" />
      </div>
    );
  const ocorrencia = recurso.dados;
  if (recurso.erro || !ocorrencia)
    return (
      <Alert variant="destructive">
        <AlertDescription>
          {recurso.erro ?? "Ocorrência não encontrada."}
        </AlertDescription>
      </Alert>
    );
  if (ocorrencia.status !== "AGUARDANDO_RELATORIO")
    return (
      <div className="space-y-4">
        <Alert>
          <AlertDescription>
            {ocorrencia.status === "CONCLUIDA"
              ? "Esta ocorrência já foi concluída."
              : "Registre o retorno ao quartel antes de preencher o relatório."}
          </AlertDescription>
        </Alert>
        <BotaoLink href={`/ocorrencias/${numero}`}>Ver ficha</BotaoLink>
      </div>
    );
  return (
    <form
      onSubmit={revisar}
      noValidate
      className="space-y-6"
      aria-busy={enviando}
    >
      <div>
        <BotaoLink variant="ghost" href={`/ocorrencias/${numero}`}>
          <ArrowLeft className="size-4" aria-hidden />
          Voltar para a ficha
        </BotaoLink>
        <p className="tabular font-bold text-primary">{numero}</p>
        <h1 tabIndex={-1} className="text-2xl font-bold">
          Preenchimento final e atendimento pré-hospitalar (APH)
        </h1>
        <p>
          Responda às perguntas obrigatórias. Documentos e identificação da
          vítima são opcionais.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          O rascunho é mantido nesta aba por até 24 horas e pode ser recuperado
          após novo login com a mesma conta. Sair pelo botão “Sair” apaga os
          rascunhos. Se o navegador bloquear o armazenamento, mantenha esta
          página aberta.
        </p>
      </div>
      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {mensagem}
      </p>
      <CartaoSecao titulo="Vítimas e atendimento">
        <Pergunta
          id="houveVitimas"
          rotulo="Houve vítimas?"
          valor={dados.houveVitimas}
          erro={erro("houveVitimas")}
          aoMudar={(v) =>
            alterar({
              houveVitimas: v,
              ...(!v
                ? {
                    vitimas: [],
                    houveEncaminhamento: false,
                    hospitais: [],
                    outroHospital: "",
                  }
                : {}),
            })
          }
        />
        {dados.houveVitimas && (
          <div className="mt-4 space-y-4">
            {dados.vitimas.map((v, i) => (
              <fieldset
                key={v.id}
                className="rounded-md border border-input p-4"
              >
                <legend className="px-2 font-semibold">Vítima {i + 1}</legend>
                <div className="mb-3 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remover vítima ${i + 1}`}
                    onClick={() => removerVitima(v.id, i)}
                  >
                    <Trash2 aria-hidden className="size-4 text-destructive" />
                  </Button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor={`nome-${v.id}`}>Nome (opcional)</Label>
                    <Input
                      id={`nome-${v.id}`}
                      value={v.nome ?? ""}
                      placeholder="Não identificada"
                      onChange={(e) =>
                        atualizarVitima(v.id, { nome: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor={`idade-${v.id}`}>Idade (opcional)</Label>
                    <Input
                      id={`idade-${v.id}`}
                      type="number"
                      min={0}
                      max={130}
                      aria-describedby={
                        v.idade !== undefined &&
                        (!Number.isInteger(v.idade) ||
                          v.idade < 0 ||
                          v.idade > 130)
                          ? `idade-${v.id}-erro`
                          : undefined
                      }
                      aria-invalid={
                        v.idade !== undefined &&
                        (!Number.isInteger(v.idade) ||
                          v.idade < 0 ||
                          v.idade > 130)
                      }
                      value={v.idade ?? ""}
                      onChange={(e) =>
                        atualizarVitima(v.id, {
                          idade:
                            e.target.value === ""
                              ? undefined
                              : Number(e.target.value),
                        })
                      }
                    />
                    {v.idade !== undefined &&
                      (!Number.isInteger(v.idade) ||
                        v.idade < 0 ||
                        v.idade > 130) && (
                        <p
                          id={`idade-${v.id}-erro`}
                          className="text-sm text-destructive"
                        >
                          Informe uma idade inteira entre 0 e 130 anos ou deixe
                          em branco.
                        </p>
                      )}
                  </div>
                  <div>
                    <Label htmlFor={`cpf-${v.id}`}>CPF (opcional)</Label>
                    <Input
                      id={`cpf-${v.id}`}
                      inputMode="numeric"
                      maxLength={14}
                      value={v.cpf ?? ""}
                      aria-invalid={!cpfValido(v.cpf)}
                      aria-describedby={`cpf-${v.id}-ajuda${!cpfValido(v.cpf) ? ` cpf-${v.id}-erro` : ""}`}
                      onChange={(e) =>
                        atualizarVitima(v.id, { cpf: e.target.value })
                      }
                    />
                    <p
                      id={`cpf-${v.id}-ajuda`}
                      className="text-sm text-muted-foreground"
                    >
                      Informe 11 dígitos, com ou sem pontuação, ou deixe em
                      branco.
                    </p>
                    {!cpfValido(v.cpf) && (
                      <p
                        id={`cpf-${v.id}-erro`}
                        className="text-sm text-destructive"
                      >
                        CPF inválido. Confira os dígitos ou deixe em branco.
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor={`rg-${v.id}`}>RG (opcional)</Label>
                    <Input
                      id={`rg-${v.id}`}
                      maxLength={30}
                      value={v.rg ?? ""}
                      onChange={(e) =>
                        atualizarVitima(v.id, { rg: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor={`estado-${v.id}`}>
                      Estado da vítima (obrigatório)
                    </Label>
                    <select
                      id={`estado-${v.id}`}
                      required
                      value={v.estado}
                      onChange={(e) =>
                        atualizarVitima(v.id, {
                          estado: e.target.value as EstadoVitima,
                        })
                      }
                      className="w-full rounded-md border border-input bg-card px-3"
                    >
                      {Object.entries(ESTADO_VITIMA_LABEL).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </fieldset>
            ))}
            <Button
              id="adicionar-vitima"
              type="button"
              variant="outline"
              onClick={adicionarVitima}
            >
              <Plus className="size-4" aria-hidden />
              Adicionar vítima
            </Button>
            {erro("vitimas") && (
              <p className="text-sm text-destructive">{erro("vitimas")}</p>
            )}
            <p>
              Óbito:{" "}
              {rascunho.houveObito
                ? "Sim, conforme o estado das vítimas."
                : "Não registrado."}
            </p>
          </div>
        )}
        {dados.houveVitimas !== false && (
          <div className="mt-5">
            <Pergunta
              id="encaminhamento"
              rotulo="Houve encaminhamento hospitalar?"
              valor={dados.houveEncaminhamento}
              erro={erro("houveEncaminhamentoHospitalar")}
              aoMudar={(v) =>
                alterar({
                  houveEncaminhamento: v,
                  ...(!v ? { hospitais: [], outroHospital: "" } : {}),
                })
              }
            />
          </div>
        )}
        {dados.houveEncaminhamento && (
          <div className="mt-4 space-y-2">
            <Label htmlFor="outro-hospital">
              Nome de outro hospital ou unidade de saúde (opcional quando
              selecionado abaixo)
            </Label>
            <Input
              id="outro-hospital"
              maxLength={200}
              value={dados.outroHospital}
              onChange={(e) => alterar({ outroHospital: e.target.value })}
              aria-invalid={Boolean(erro("hospitaisDestino"))}
              aria-describedby={
                erro("hospitaisDestino") ? "hospitais-erro" : undefined
              }
            />
            <Opcoes
              id="hospitais"
              titulo="Selecione um ou mais hospitais, ou preencha o nome acima"
              opcoes={HOSPITAIS}
              selecionadas={dados.hospitais}
              alterar={(v) => alternar("hospitais", v)}
              erro={erro("hospitaisDestino")}
            />
          </div>
        )}
      </CartaoSecao>
      <CartaoSecao titulo="Apoio de outros órgãos">
        <Pergunta
          id="apoio"
          rotulo="Houve apoio da Polícia Militar ou de outros órgãos?"
          valor={dados.houveApoio}
          erro={erro("houveApoioExterno")}
          aoMudar={(v) =>
            alterar({
              houveApoio: v,
              ...(!v ? { orgaos: [], detalhesApoio: {} } : {}),
            })
          }
        />
        {dados.houveApoio && (
          <>
            <Opcoes
              id="orgaos"
              titulo="Órgãos de apoio (selecione ao menos um)"
              opcoes={ORGAOS_APOIO}
              selecionadas={dados.orgaos}
              alterar={(v) => alternar("orgaos", v)}
              erro={erro("orgaosApoio")}
            />
            {dados.orgaos.map((orgao, i) => (
              <div key={orgao} className="mt-3">
                <Label htmlFor={`detalhe-apoio-${i}`}>
                  Detalhes do apoio — {orgao} (opcional)
                </Label>
                <Input
                  id={`detalhe-apoio-${i}`}
                  maxLength={300}
                  placeholder="Número da viatura, equipe ou descrição"
                  value={dados.detalhesApoio[orgao] ?? ""}
                  onChange={(e) =>
                    alterar({
                      detalhesApoio: {
                        ...dados.detalhesApoio,
                        [orgao]: e.target.value,
                      },
                    })
                  }
                />
              </div>
            ))}
          </>
        )}
      </CartaoSecao>
      <CartaoSecao titulo="Relato final assinado">
        <Label htmlFor="relato">Narrativa do atendimento (obrigatório)</Label>
        <Textarea
          id="relato"
          rows={7}
          value={dados.relato}
          onChange={(e) => alterar({ relato: e.target.value })}
          required
          aria-invalid={Boolean(erro("relatoFinal"))}
          aria-describedby={`relato-ajuda${erro("relatoFinal") ? " relato-erro" : ""}`}
        />
        <p id="relato-ajuda" className="text-sm text-muted-foreground">
          Mínimo de 30 caracteres. Preenchidos: {dados.relato.trim().length}.
        </p>
        {erro("relatoFinal") && (
          <p id="relato-erro" className="text-sm text-destructive">
            {erro("relatoFinal")}
          </p>
        )}
        <p>
          Assinatura: {usuario?.nome} — matrícula {usuario?.matricula}.
        </p>
      </CartaoSecao>
      <section
        id="pendencias-fechamento"
        tabIndex={-1}
        aria-labelledby="titulo-pendencias"
        className="rounded-md border border-input p-4"
      >
        <h2 id="titulo-pendencias" className="font-semibold">
          {validacao.valido
            ? "Relatório pronto para revisão"
            : `Pendências para conclusão: ${validacao.erros.length}`}
        </h2>
        <p role="status" aria-live="polite" className="sr-only">
          {validacao.valido
            ? "Todos os requisitos do relatório estão preenchidos."
            : `${validacao.erros.length} pendências para conclusão.`}
        </p>
        <ul className="mt-2 list-disc pl-5">
          {validacao.erros.map((e, i) => (
            <li key={`${e.campo}-${i}`}>
              <a
                className="text-primary underline"
                href={`#${e.alvo ?? alvo(e.campo, e.mensagem)}`}
                onClick={(ev) => {
                  ev.preventDefault();
                  focar(e.alvo ?? alvo(e.campo, e.mensagem));
                }}
              >
                {e.mensagem}
              </a>
            </li>
          ))}
        </ul>
      </section>
      {erroGeral && (
        <Alert variant="destructive">
          <AlertDescription>{erroGeral}</AlertDescription>
        </Alert>
      )}
      {revisando && (
        <section
          className="rounded-md border border-input p-4"
          aria-labelledby="revisao-fechamento"
        >
          <h2 id="revisao-fechamento" tabIndex={-1} className="font-semibold">
            Confira antes de assinar
          </h2>
          <p>
            Vítimas: {rascunho.vitimas?.length}. Hospitais:{" "}
            {rascunho.hospitaisDestino?.join(", ") || "Sem encaminhamento"}.
            Apoio: {rascunho.orgaosApoio?.join(", ") || "Sem apoio"}.
          </p>
          <p className="mt-2 whitespace-pre-wrap">{dados.relato}</p>
          <p>A conclusão é definitiva e será assinada por {usuario?.nome}.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button type="button" onClick={concluir} disabled={enviando}>
              {enviando ? (
                <Loader2 aria-hidden className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 aria-hidden className="size-4" />
              )}
              Confirmar e assinar
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setRevisando(false);
                focar("relato");
              }}
            >
              Revisar dados
            </Button>
          </div>
        </section>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={enviando}>
          Revisar e concluir ocorrência
        </Button>
        <BotaoLink variant="outline" href={`/ocorrencias/${numero}`}>
          Voltar sem concluir
        </BotaoLink>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            if (window.confirm("Apagar o rascunho desta ocorrência?")) {
              apagar();
              setRevisando(false);
              setTentou(false);
              setMensagem("Rascunho apagado.");
              focar("houveVitimas");
            }
          }}
        >
          Apagar rascunho
        </Button>
      </div>
    </form>
  );
}
