"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CartaoSecao } from "@/components/comuns/cartao-secao";
import { useRecurso } from "@/lib/hooks/use-recurso";
import { api } from "@/lib/api/client";
import { ErroApi } from "@/lib/api/contratos";
import { validarFechamento } from "@/lib/domain/regras";
import {
  ESTADO_VITIMA_LABEL,
  HOSPITAIS,
  MATERIAIS,
  ORGAOS_APOIO,
} from "@/lib/domain/catalogos";
import type {
  AtendimentoAPH,
  EstadoVitima,
  MaterialUtilizado,
  Vitima,
} from "@/lib/domain/types";
import { useSessao } from "@/components/sessao/provedor-sessao";
import { cn } from "@/lib/utils";

/** Pergunta Sim/Não em botões grandes — rápido de responder no plantão. */
function PerguntaBinaria({
  rotulo,
  valor,
  aoMudar,
  destaqueSim,
}: {
  rotulo: string;
  valor: boolean | null;
  aoMudar: (valor: boolean) => void;
  destaqueSim?: boolean;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-foreground">{rotulo}</p>
      <div className="flex gap-2">
        {[
          { texto: "Sim", opcao: true },
          { texto: "Não", opcao: false },
        ].map(({ texto, opcao }) => {
          const ativo = valor === opcao;
          return (
            <button
              key={texto}
              type="button"
              aria-pressed={ativo}
              onClick={() => aoMudar(opcao)}
              className={cn(
                "h-10 min-w-20 rounded-md border px-4 text-sm font-semibold transition-colors",
                ativo && opcao && destaqueSim
                  ? "border-destructive bg-destructive/10 text-destructive"
                  : ativo
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-muted",
              )}
            >
              {texto}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Grupo de opções múltiplas em formato de "chips". */
function SelecaoMultipla({
  opcoes,
  selecionadas,
  aoAlternar,
}: {
  opcoes: readonly string[];
  selecionadas: string[];
  aoAlternar: (valor: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {opcoes.map((opcao) => {
        const ativo = selecionadas.includes(opcao);
        return (
          <button
            key={opcao}
            type="button"
            aria-pressed={ativo}
            onClick={() => aoAlternar(opcao)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm transition-colors",
              ativo
                ? "border-primary bg-accent font-medium text-accent-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-muted",
            )}
          >
            {opcao}
          </button>
        );
      })}
    </div>
  );
}

const ESTADOS: EstadoVitima[] = [
  "ILESA",
  "FERIDA_LEVE",
  "FERIDA_GRAVE",
  "OBITO",
];

export function FormularioFechamento({ numero }: { numero: string }) {
  const router = useRouter();
  const { usuario } = useSessao();
  const recurso = useRecurso(() => api.obterOcorrencia(numero), [numero]);

  const [houveVitimas, setHouveVitimas] = useState<boolean | null>(null);
  const [vitimas, setVitimas] = useState<Vitima[]>([]);
  const [houveEncaminhamento, setHouveEncaminhamento] = useState<boolean | null>(
    null,
  );
  const [hospitais, setHospitais] = useState<string[]>([]);
  const [houveApoio, setHouveApoio] = useState<boolean | null>(null);
  const [orgaos, setOrgaos] = useState<string[]>([]);
  const [materiais, setMateriais] = useState<MaterialUtilizado[]>([]);
  const [semMateriais, setSemMateriais] = useState(false);
  const [relato, setRelato] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  // O óbito é derivado do estado das vítimas — evita contradição entre campos.
  const houveObito = vitimas.some((v) => v.estado === "OBITO");

  const rascunho = useMemo<Partial<AtendimentoAPH>>(
    () => ({
      houveVitimas: houveVitimas ?? undefined,
      vitimas,
      houveObito: houveVitimas === false ? false : houveObito,
      houveEncaminhamentoHospitalar: houveEncaminhamento ?? undefined,
      hospitaisDestino: hospitais,
      houveApoioExterno: houveApoio ?? undefined,
      orgaosApoio: orgaos,
      materiaisUtilizados: materiais,
      nenhumMaterialUtilizado: semMateriais,
      relatoFinal: relato,
      responsavelMatricula: usuario?.matricula ?? "",
      responsavelNome: usuario?.nome ?? "",
    }),
    [
      houveVitimas,
      vitimas,
      houveObito,
      houveEncaminhamento,
      hospitais,
      houveApoio,
      orgaos,
      materiais,
      semMateriais,
      relato,
      usuario,
    ],
  );

  // A mesma função que o servidor usa — a trava é consistente nos dois lados.
  const validacao = validarFechamento(rascunho);

  function adicionarVitima() {
    setVitimas((atual) => [
      ...atual,
      { id: `vit-${Date.now()}-${atual.length}`, estado: "FERIDA_LEVE" },
    ]);
  }

  function atualizarVitima(id: string, campos: Partial<Vitima>) {
    setVitimas((atual) =>
      atual.map((v) => (v.id === id ? { ...v, ...campos } : v)),
    );
  }

  function adicionarMaterial() {
    const padrao = MATERIAIS[0];
    setMateriais((atual) => [
      ...atual,
      {
        id: `mat-${Date.now()}-${atual.length}`,
        nome: padrao.nome,
        unidade: padrao.unidade,
        quantidade: 1,
      },
    ]);
    setSemMateriais(false);
  }

  function alternar(
    lista: string[],
    definir: (valor: string[]) => void,
    valor: string,
  ) {
    definir(
      lista.includes(valor)
        ? lista.filter((v) => v !== valor)
        : [...lista, valor],
    );
  }

  async function concluir() {
    setErroGeral(null);
    setEnviando(true);
    try {
      await api.fecharOcorrencia(numero, rascunho as AtendimentoAPH);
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

  if (recurso.carregando) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64 rounded-md" />
        <Skeleton className="h-96 rounded-md" />
      </div>
    );
  }

  const ocorrencia = recurso.dados;

  if (recurso.erro || !ocorrencia) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          {recurso.erro ?? "Ocorrência não encontrada."}
        </AlertDescription>
      </Alert>
    );
  }

  if (ocorrencia.status !== "AGUARDANDO_RELATORIO") {
    return (
      <div className="space-y-4">
        <Alert>
          <AlertDescription>
            {ocorrencia.status === "CONCLUIDA"
              ? "Esta ocorrência já foi concluída e não pode ser reaberta."
              : "O preenchimento final só é liberado depois que a guarnição regressa ao quartel."}
          </AlertDescription>
        </Alert>
        <Button
          variant="outline"
          render={<Link href={`/ocorrencias/${numero}`} />}
        >
          <ArrowLeft className="size-4" aria-hidden />
          Ver ficha da ocorrência
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Button
          variant="ghost"
          size="sm"
          className="mb-3"
          render={<Link href={`/ocorrencias/${numero}`} />}
        >
          <ArrowLeft className="size-4" aria-hidden />
          Voltar para a ficha
        </Button>
        <p className="tabular text-sm font-bold text-primary">
          {ocorrencia.numero}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
          Preenchimento final e APH
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Todos os campos abaixo são obrigatórios. A ocorrência só passa para{" "}
          <strong>concluída</strong> quando a validação estiver completa.
        </p>
      </div>

      <CartaoSecao titulo="Vítimas e atendimento">
        <div className="space-y-5">
          <PerguntaBinaria
            rotulo="Houve vítimas?"
            valor={houveVitimas}
            aoMudar={(valor) => {
              setHouveVitimas(valor);
              if (!valor) {
                setVitimas([]);
                setHouveEncaminhamento(false);
                setHospitais([]);
              }
            }}
          />

          {houveVitimas ? (
            <div className="space-y-3">
              {vitimas.map((vitima, indice) => (
                <div
                  key={vitima.id}
                  className="rounded-md border border-border p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold text-foreground">
                      Vítima {indice + 1}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() =>
                        setVitimas((atual) =>
                          atual.filter((v) => v.id !== vitima.id),
                        )
                      }
                      aria-label={`Remover vítima ${indice + 1}`}
                    >
                      <Trash2 className="size-4 text-destructive" aria-hidden />
                    </Button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor={`nome-${vitima.id}`}>Nome</Label>
                      <Input
                        id={`nome-${vitima.id}`}
                        placeholder="Não identificada"
                        value={vitima.nome ?? ""}
                        onChange={(e) =>
                          atualizarVitima(vitima.id, {
                            nome: e.target.value || undefined,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`idade-${vitima.id}`}>Idade</Label>
                      <Input
                        id={`idade-${vitima.id}`}
                        type="number"
                        min={0}
                        max={130}
                        value={vitima.idade ?? ""}
                        onChange={(e) =>
                          atualizarVitima(vitima.id, {
                            idade: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`estado-${vitima.id}`}>Estado</Label>
                      <select
                        id={`estado-${vitima.id}`}
                        value={vitima.estado}
                        onChange={(e) =>
                          atualizarVitima(vitima.id, {
                            estado: e.target.value as EstadoVitima,
                          })
                        }
                        className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                      >
                        {ESTADOS.map((estado) => (
                          <option key={estado} value={estado}>
                            {ESTADO_VITIMA_LABEL[estado]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}

              <Button type="button" variant="outline" onClick={adicionarVitima}>
                <Plus className="size-4" aria-hidden />
                Adicionar vítima
              </Button>
            </div>
          ) : null}

          {/* O óbito não é digitado: deriva do estado marcado nas vítimas. */}
          <div
            className={cn(
              "rounded-md border p-4",
              houveObito
                ? "border-destructive/30 bg-destructive/5"
                : "border-border",
            )}
          >
            <p className="text-sm font-medium text-foreground">Houve óbito?</p>
            <p
              className={cn(
                "mt-1 text-lg font-bold",
                houveObito ? "text-destructive" : "text-foreground",
              )}
            >
              {houveObito ? "Sim" : "Não"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Definido automaticamente pelo estado registrado nas vítimas.
            </p>
          </div>
        </div>
      </CartaoSecao>

      <CartaoSecao titulo="Encaminhamento hospitalar">
        <div className="space-y-4">
          <PerguntaBinaria
            rotulo="A vítima foi encaminhada a alguma unidade de saúde?"
            valor={houveEncaminhamento}
            aoMudar={(valor) => {
              setHouveEncaminhamento(valor);
              if (!valor) setHospitais([]);
            }}
          />
          {houveEncaminhamento ? (
            <div>
              <p className="mb-2 text-sm font-medium text-foreground">
                Selecione o hospital de destino
              </p>
              <SelecaoMultipla
                opcoes={HOSPITAIS}
                selecionadas={hospitais}
                aoAlternar={(valor) =>
                  alternar(hospitais, setHospitais, valor)
                }
              />
            </div>
          ) : null}
        </div>
      </CartaoSecao>

      <CartaoSecao titulo="Apoio de outros órgãos">
        <div className="space-y-4">
          <PerguntaBinaria
            rotulo="Houve apoio da Polícia Militar ou de outros órgãos?"
            valor={houveApoio}
            aoMudar={(valor) => {
              setHouveApoio(valor);
              if (!valor) setOrgaos([]);
            }}
          />
          {houveApoio ? (
            <div>
              <p className="mb-2 text-sm font-medium text-foreground">
                Selecione os órgãos que apoiaram
              </p>
              <SelecaoMultipla
                opcoes={ORGAOS_APOIO}
                selecionadas={orgaos}
                aoAlternar={(valor) => alternar(orgaos, setOrgaos, valor)}
              />
            </div>
          ) : null}
        </div>
      </CartaoSecao>

      <CartaoSecao
        titulo="Materiais utilizados"
        descricao="Relacione o que foi gasto ou declare que nenhum material foi utilizado."
      >
        <div className="space-y-4">
          {materiais.map((material, indice) => (
            <div
              key={material.id}
              className="grid gap-3 rounded-md border border-border p-3 sm:grid-cols-[1fr_120px_auto] sm:items-end"
            >
              <div className="space-y-1.5">
                <Label htmlFor={`material-${material.id}`}>Material</Label>
                <select
                  id={`material-${material.id}`}
                  value={material.nome}
                  onChange={(e) => {
                    const escolhido = MATERIAIS.find(
                      (m) => m.nome === e.target.value,
                    );
                    setMateriais((atual) =>
                      atual.map((m) =>
                        m.id === material.id
                          ? {
                              ...m,
                              nome: e.target.value,
                              unidade: escolhido?.unidade ?? m.unidade,
                            }
                          : m,
                      ),
                    );
                  }}
                  className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  {MATERIAIS.map((opcao) => (
                    <option key={opcao.nome} value={opcao.nome}>
                      {opcao.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`qtd-${material.id}`}>
                  Quantidade ({material.unidade})
                </Label>
                <Input
                  id={`qtd-${material.id}`}
                  type="number"
                  min={1}
                  value={material.quantidade}
                  onChange={(e) =>
                    setMateriais((atual) =>
                      atual.map((m) =>
                        m.id === material.id
                          ? { ...m, quantidade: Number(e.target.value) || 1 }
                          : m,
                      ),
                    )
                  }
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() =>
                  setMateriais((atual) =>
                    atual.filter((m) => m.id !== material.id),
                  )
                }
                aria-label={`Remover material ${indice + 1}`}
              >
                <Trash2 className="size-4 text-destructive" aria-hidden />
              </Button>
            </div>
          ))}

          <div className="flex flex-wrap items-center gap-4">
            <Button type="button" variant="outline" onClick={adicionarMaterial}>
              <Plus className="size-4" aria-hidden />
              Adicionar material
            </Button>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
              <Checkbox
                checked={semMateriais}
                onCheckedChange={(marcado) => {
                  setSemMateriais(marcado === true);
                  if (marcado === true) setMateriais([]);
                }}
              />
              Nenhum material foi utilizado
            </label>
          </div>
        </div>
      </CartaoSecao>

      <CartaoSecao titulo="Relato final assinado">
        <div className="space-y-2">
          <Label htmlFor="relato">Narrativa do atendimento</Label>
          <Textarea
            id="relato"
            rows={7}
            value={relato}
            onChange={(e) => setRelato(e.target.value)}
            placeholder="Descreva o que a guarnição encontrou, as ações executadas e como a ocorrência foi encerrada…"
          />
          <p className="tabular text-xs text-muted-foreground">
            {relato.trim().length} caracteres · mínimo de 30
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Assinatura: <strong className="text-foreground">{usuario?.nome}</strong>{" "}
            (matrícula {usuario?.matricula})
          </p>
        </div>
      </CartaoSecao>

      {/* Painel que explicita por que o botão está travado. */}
      <CartaoSecao titulo="Validação para conclusão">
        {validacao.valido ? (
          <div className="flex items-center gap-2.5 rounded-md border border-status-concluida/25 bg-status-concluida-suave p-4">
            <CheckCircle2
              className="size-5 shrink-0 text-status-concluida"
              aria-hidden
            />
            <p className="text-sm font-medium text-status-concluida">
              Todos os campos obrigatórios estão preenchidos. A ficha pode ser
              concluída.
            </p>
          </div>
        ) : (
          <div className="rounded-md border border-status-andamento/25 bg-status-andamento-suave p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-status-andamento">
              <AlertTriangle className="size-4 shrink-0" aria-hidden />
              Pendências ({validacao.erros.length})
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-status-andamento">
              {validacao.erros.map((erro) => (
                <li key={`${erro.campo}-${erro.mensagem}`}>{erro.mensagem}</li>
              ))}
            </ul>
          </div>
        )}
      </CartaoSecao>

      {erroGeral ? (
        <Alert variant="destructive">
          <AlertDescription>{erroGeral}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          size="lg"
          disabled={!validacao.valido || enviando}
          onClick={concluir}
          title={
            validacao.valido
              ? "Concluir a ocorrência"
              : "Preencha os campos obrigatórios para liberar a conclusão"
          }
        >
          {enviando ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Concluindo…
            </>
          ) : (
            <>
              <CheckCircle2 className="size-4" aria-hidden />
              Concluir ocorrência
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          render={<Link href={`/ocorrencias/${numero}`} />}
        >
          Cancelar
        </Button>
      </div>
    </div>
  );
}
