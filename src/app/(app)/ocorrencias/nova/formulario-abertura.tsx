"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CartaoSecao } from "@/components/comuns/cartao-secao";
import { useRecurso } from "@/lib/hooks/use-recurso";
import { api } from "@/lib/api/client";
import { ErroApi } from "@/lib/api/contratos";
import { gerarProtocolo } from "@/lib/domain/regras";
import {
  BAIRROS,
  BOMBEIROS,
  GRAVIDADE_LABEL,
  NATUREZA_LABEL,
  ORIGEM_LABEL,
  VIATURAS,
} from "@/lib/domain/catalogos";
import type { Gravidade, NaturezaOcorrencia, OrigemChamado } from "@/lib/domain/types";

const esquema = z.object({
  origem: z.string().min(1),
  natureza: z.string().min(1),
  gravidade: z.string().min(1),
  titulo: z.string().trim().min(3, "Descreva a ocorrência em poucas palavras."),
  descricaoInicial: z.string().trim().max(2000).optional().default(""),
  solicitanteNome: z.string().trim().max(120).optional().default(""),
  solicitanteTelefone: z.string().trim().max(20).optional().default(""),
  cep: z.string().trim().max(9).optional().default(""),
  logradouro: z.string().trim().min(3, "Informe o logradouro."),
  numero: z.string().trim().max(10).optional().default(""),
  complemento: z.string().trim().max(80).optional().default(""),
  bairro: z.string().trim().min(2, "Informe o bairro."),
  cidade: z.string().trim().min(2, "Informe a cidade."),
  uf: z.string().trim().length(2, "UF com 2 letras."),
  pontoReferencia: z.string().trim().max(120).optional().default(""),
  viaturasIds: z.array(z.string()).min(1, "Selecione ao menos uma viatura."),
  equipeIds: z.array(z.string()).min(1, "Selecione ao menos um bombeiro."),
});

type Formulario = z.input<typeof esquema>;

export function FormularioAbertura() {
  const router = useRouter();
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  // Prévia do protocolo: o número definitivo é gerado no fechamento da requisição.
  const existentes = useRecurso(
    () => api.listarOcorrencias({ porPagina: 500 }),
    [],
  );
  const protocoloPrevisto = existentes.dados
    ? gerarProtocolo(existentes.dados.dados.map((o) => o.numero))
    : null;

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Formulario>({
    resolver: zodResolver(esquema),
    defaultValues: {
      origem: "RADIO",
      natureza: "ATENDIMENTO_PRE_HOSPITALAR",
      gravidade: "MEDIA",
      titulo: "",
      descricaoInicial: "",
      cidade: "Uberlândia",
      uf: "MG",
      viaturasIds: [],
      equipeIds: [],
    },
  });

  // `useWatch` assina o campo de forma memoizável — diferente de `watch()`,
  // que devolve uma função nova a cada renderização.
  const viaturasIds = useWatch({ control, name: "viaturasIds" }) ?? [];
  const equipeIds = useWatch({ control, name: "equipeIds" }) ?? [];

  function alternar(campo: "viaturasIds" | "equipeIds", id: string) {
    // Usa os valores já observados: chamar `watch` dentro do callback faria
    // uma leitura fora do ciclo de renderização.
    const atual = campo === "viaturasIds" ? viaturasIds : equipeIds;
    setValue(
      campo,
      atual.includes(id) ? atual.filter((v) => v !== id) : [...atual, id],
      { shouldValidate: true },
    );
  }

  async function aoEnviar(dados: Formulario) {
    setErroGeral(null);
    try {
      const criada = await api.criarOcorrencia({
        origem: dados.origem as OrigemChamado,
        natureza: dados.natureza as NaturezaOcorrencia,
        gravidade: dados.gravidade as Gravidade,
        titulo: dados.titulo,
        descricaoInicial: dados.descricaoInicial ?? "",
        solicitante: {
          nome: dados.solicitanteNome || undefined,
          telefone: dados.solicitanteTelefone || undefined,
        },
        endereco: {
          cep: dados.cep || undefined,
          logradouro: dados.logradouro,
          numero: dados.numero || undefined,
          complemento: dados.complemento || undefined,
          bairro: dados.bairro,
          cidade: dados.cidade,
          uf: dados.uf.toUpperCase(),
          pontoReferencia: dados.pontoReferencia || undefined,
        },
        viaturasIds: dados.viaturasIds,
        equipeIds: dados.equipeIds,
      });

      toast.success(`Ocorrência ${criada.numero} aberta`, {
        description: "Guarnição despachada. Registre os horários na central.",
      });
      router.push(`/ocorrencias/${criada.numero}`);
    } catch (falha) {
      setErroGeral(
        falha instanceof ErroApi
          ? falha.message
          : "Não foi possível registrar a ocorrência.",
      );
    }
  }

  return (
    <form onSubmit={handleSubmit(aoEnviar)} className="space-y-6" noValidate>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Registro de chamado e despacho
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          A ocorrência nasce como <strong>em andamento</strong> e recebe o
          protocolo sequencial do mês automaticamente.
        </p>
      </div>

      <CartaoSecao titulo="Novo registro de ocorrência">
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="protocolo">
              Número da ocorrência (gerado automático)
            </Label>
            <div
              id="protocolo"
              className="tabular flex h-10 items-center rounded-md border border-border bg-muted px-3 font-semibold text-foreground"
            >
              {protocoloPrevisto ?? "Calculando…"}
            </div>
            <p className="text-xs text-muted-foreground">
              Padrão ANO-MÊS-SEQUENCIAL. O número é confirmado ao registrar.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="origem">Origem do chamado</Label>
              <select
                id="origem"
                {...register("origem")}
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                {Object.entries(ORIGEM_LABEL).map(([valor, rotulo]) => (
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
                {...register("natureza")}
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                {Object.entries(NATUREZA_LABEL).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="gravidade">Gravidade</Label>
              <select
                id="gravidade"
                {...register("gravidade")}
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                {Object.entries(GRAVIDADE_LABEL).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="titulo">Título da ocorrência</Label>
            <Input
              id="titulo"
              placeholder="Ex.: Incêndio em residência, Resgate veicular…"
              aria-invalid={Boolean(errors.titulo)}
              {...register("titulo")}
            />
            {errors.titulo ? (
              <p className="text-xs font-medium text-destructive">
                {errors.titulo.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="descricaoInicial">Descrição detalhada</Label>
            <Textarea
              id="descricaoInicial"
              rows={4}
              placeholder="Relate o ocorrido com o máximo de detalhes (local, vítimas, equipes acionadas, etc.)…"
              {...register("descricaoInicial")}
            />
          </div>
        </div>
      </CartaoSecao>

      <CartaoSecao titulo="Endereço da ocorrência">
        <div className="grid gap-4 sm:grid-cols-6">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="cep">CEP</Label>
            <Input id="cep" placeholder="00000-000" {...register("cep")} />
          </div>
          <div className="space-y-2 sm:col-span-4">
            <Label htmlFor="logradouro">Logradouro</Label>
            <Input
              id="logradouro"
              placeholder="Rua, avenida, rodovia…"
              aria-invalid={Boolean(errors.logradouro)}
              {...register("logradouro")}
            />
            {errors.logradouro ? (
              <p className="text-xs font-medium text-destructive">
                {errors.logradouro.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2 sm:col-span-1">
            <Label htmlFor="numero">Número</Label>
            <Input id="numero" {...register("numero")} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="complemento">Complemento</Label>
            <Input id="complemento" {...register("complemento")} />
          </div>
          <div className="space-y-2 sm:col-span-3">
            <Label htmlFor="bairro">Bairro</Label>
            <Input
              id="bairro"
              list="lista-bairros"
              aria-invalid={Boolean(errors.bairro)}
              {...register("bairro")}
            />
            <datalist id="lista-bairros">
              {BAIRROS.map((bairro) => (
                <option key={bairro} value={bairro} />
              ))}
            </datalist>
            {errors.bairro ? (
              <p className="text-xs font-medium text-destructive">
                {errors.bairro.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2 sm:col-span-4">
            <Label htmlFor="cidade">Cidade</Label>
            <Input id="cidade" {...register("cidade")} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="uf">UF</Label>
            <Input id="uf" maxLength={2} className="uppercase" {...register("uf")} />
          </div>
          <div className="space-y-2 sm:col-span-6">
            <Label htmlFor="pontoReferencia">Ponto de referência</Label>
            <Input
              id="pontoReferencia"
              placeholder="Próximo ao posto, em frente à escola…"
              {...register("pontoReferencia")}
            />
          </div>
        </div>
      </CartaoSecao>

      <CartaoSecao
        titulo="Solicitante"
        descricao="Opcional — preencha quando a identificação estiver disponível."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="solicitanteNome">Nome</Label>
            <Input id="solicitanteNome" {...register("solicitanteNome")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="solicitanteTelefone">Telefone</Label>
            <Input
              id="solicitanteTelefone"
              placeholder="(00) 00000-0000"
              {...register("solicitanteTelefone")}
            />
          </div>
        </div>
      </CartaoSecao>

      <CartaoSecao
        titulo="Despacho rápido"
        descricao="Selecione as viaturas e a guarnição que estão saindo da garagem."
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-foreground">
              Viaturas
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {VIATURAS.map((viatura) => {
                const marcada = viaturasIds.includes(viatura.id);
                return (
                  <label
                    key={viatura.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors ${
                      marcada
                        ? "border-primary bg-accent"
                        : "border-border hover:bg-muted/60"
                    }`}
                  >
                    <Checkbox
                      checked={marcada}
                      onCheckedChange={() => alternar("viaturasIds", viatura.id)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">
                        {viatura.prefixo}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {viatura.tipo}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.viaturasIds ? (
              <p className="mt-2 text-xs font-medium text-destructive">
                {errors.viaturasIds.message}
              </p>
            ) : null}
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-foreground">
              Guarnição
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {BOMBEIROS.map((bombeiro) => {
                const marcada = equipeIds.includes(bombeiro.id);
                return (
                  <label
                    key={bombeiro.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors ${
                      marcada
                        ? "border-primary bg-accent"
                        : "border-border hover:bg-muted/60"
                    }`}
                  >
                    <Checkbox
                      checked={marcada}
                      onCheckedChange={() => alternar("equipeIds", bombeiro.id)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-foreground">
                        {bombeiro.nome}
                      </span>
                      <span className="tabular block text-xs text-muted-foreground">
                        Matrícula {bombeiro.matricula}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.equipeIds ? (
              <p className="mt-2 text-xs font-medium text-destructive">
                {errors.equipeIds.message}
              </p>
            ) : null}
          </fieldset>
        </div>
      </CartaoSecao>

      {erroGeral ? (
        <Alert variant="destructive">
          <AlertDescription>{erroGeral}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Registrando…
            </>
          ) : (
            <>
              <Siren className="size-4" aria-hidden />
              Registrar ocorrência
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => router.back()}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
