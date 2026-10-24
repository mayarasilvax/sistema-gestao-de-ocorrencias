"use client";

import { useEffect, useState } from "react";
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
import { useRascunho } from "@/lib/hooks/use-rascunho";
import { useSessao } from "@/components/sessao/provedor-sessao";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CartaoSecao } from "@/components/comuns/cartao-secao";
import { useRecurso } from "@/lib/hooks/use-recurso";
import { api } from "@/lib/api/client";
import { ErroApi } from "@/lib/api/contratos";
import { gerarProtocolo } from "@/lib/domain/regras";
import {
  UFS,
  BAIRROS,
  BOMBEIROS,
  GRAVIDADE_LABEL,
  NATUREZA_LABEL,
  ORIGEM_LABEL,
  VIATURAS,
} from "@/lib/domain/catalogos";
import type {
  Gravidade,
  NaturezaOcorrencia,
  OrigemChamado,
} from "@/lib/domain/types";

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
  uf: z.enum(UFS, { error: "Selecione uma UF válida." }),
  pontoReferencia: z.string().trim().max(120).optional().default(""),
  viaturasIds: z.array(z.string()).min(1, "Selecione ao menos uma viatura."),
  equipeIds: z.array(z.string()).min(1, "Selecione ao menos um bombeiro."),
});

type Formulario = z.input<typeof esquema>;

const INICIAL_ABERTURA: Formulario = {
  origem: "RADIO",
  natureza: "ATENDIMENTO_PRE_HOSPITALAR",
  gravidade: "MEDIA",
  titulo: "",
  descricaoInicial: "",
  solicitanteNome: "",
  solicitanteTelefone: "",
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "Uberlândia",
  uf: "MG",
  pontoReferencia: "",
  viaturasIds: [],
  equipeIds: [],
};
const esquemaRascunho = z.object({
  origem: z.string(),
  natureza: z.string(),
  gravidade: z.string(),
  titulo: z.string(),
  descricaoInicial: z.string(),
  solicitanteNome: z.string(),
  solicitanteTelefone: z.string(),
  cep: z.string(),
  logradouro: z.string(),
  numero: z.string(),
  complemento: z.string(),
  bairro: z.string(),
  cidade: z.string(),
  uf: z.enum(UFS),
  pontoReferencia: z.string(),
  viaturasIds: z.array(z.string()),
  equipeIds: z.array(z.string()),
});
const lerAbertura = (valor: unknown) => {
  const resultado = esquemaRascunho.safeParse(valor);
  return resultado.success ? resultado.data : null;
};

export function FormularioAbertura() {
  const router = useRouter();
  const { usuario } = useSessao();
  const [rascunho, gravarRascunho, apagarRascunho] = useRascunho(
    `abertura:${usuario?.matricula}`,
    INICIAL_ABERTURA,
    lerAbertura,
  );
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
    subscribe,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Formulario>({
    resolver: zodResolver(esquema),
    shouldFocusError: false,
    defaultValues: INICIAL_ABERTURA,
    values: rascunho,
  });

  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ values }) => gravarRascunho(values),
      }),
    [subscribe, gravarRascunho],
  );
  const obrigatorios = new Set([
    "origem",
    "natureza",
    "gravidade",
    "titulo",
    "logradouro",
    "bairro",
    "cidade",
    "uf",
  ]);
  function atributosCampo(campo: keyof Formulario) {
    return {
      required: obrigatorios.has(campo),
      "aria-invalid": Boolean(errors[campo]),
      "aria-describedby": errors[campo] ? `${campo}-erro` : undefined,
      "aria-required": obrigatorios.has(campo) || undefined,
    };
  }
  function erroCampo(campo: keyof Formulario) {
    return errors[campo]?.message ? (
      <p id={`${campo}-erro`} className="text-sm text-destructive">
        {String(errors[campo]?.message)}
      </p>
    ) : null;
  }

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

      apagarRascunho();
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
    <form
      onSubmit={handleSubmit(aoEnviar, () =>
        requestAnimationFrame(() =>
          document.getElementById("erros-abertura")?.focus(),
        ),
      )}
      className="space-y-6"
      aria-busy={isSubmitting}
      noValidate
    >
      <div>
        <h1
          tabIndex={-1}
          className="text-2xl font-bold tracking-tight text-foreground"
        >
          Registro de chamado e despacho
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          A ocorrência nasce como <strong>em andamento</strong> e recebe o
          protocolo sequencial do mês automaticamente.
        </p>
      </div>

      <p className="text-sm text-muted-foreground">
        Campos obrigatórios estão identificados. O rascunho fica nesta aba por
        até 24 horas; sair explicitamente apaga os rascunhos.
      </p>
      {Object.keys(errors).length > 0 && (
        <section
          id="erros-abertura"
          tabIndex={-1}
          role="alert"
          aria-labelledby="titulo-erros-abertura"
          className="rounded-md border border-destructive p-4"
        >
          <h2 id="titulo-erros-abertura" className="font-semibold">
            Confira os campos antes de registrar
          </h2>
          <ul className="list-disc pl-5">
            {Object.entries(errors).map(([campo, falha]) => (
              <li key={campo}>
                <a
                  className="text-primary underline"
                  href={`#${campo}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(campo)?.focus();
                  }}
                >
                  {String(falha?.message ?? "Revise este campo.")}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <CartaoSecao titulo="Novo registro de ocorrência">
        <div className="space-y-5">
          <div className="space-y-2">
            <p id="protocolo-rotulo" className="font-medium">
              Número da ocorrência (gerado automático)
            </p>
            <div
              id="protocolo"
              role="status"
              aria-labelledby="protocolo-rotulo"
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
              <Label htmlFor="origem">Origem do chamado (obrigatório)</Label>
              <select
                id="origem"
                {...register("origem")}
                {...atributosCampo("origem")}
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                {Object.entries(ORIGEM_LABEL).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
              {erroCampo("origem")}
            </div>

            <div className="space-y-2">
              <Label htmlFor="natureza">Natureza (obrigatório)</Label>
              <select
                id="natureza"
                {...register("natureza")}
                {...atributosCampo("natureza")}
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                {Object.entries(NATUREZA_LABEL).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
              {erroCampo("natureza")}
            </div>

            <div className="space-y-2">
              <Label htmlFor="gravidade">Gravidade (obrigatório)</Label>
              <select
                id="gravidade"
                {...register("gravidade")}
                {...atributosCampo("gravidade")}
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                {Object.entries(GRAVIDADE_LABEL).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
              {erroCampo("gravidade")}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="titulo">Título da ocorrência (obrigatório)</Label>
            <Input
              id="titulo"
              placeholder="Ex.: Incêndio em residência, Resgate veicular…"
              {...register("titulo")}
              {...atributosCampo("titulo")}
            />
            {erroCampo("titulo")}
          </div>

          <div className="space-y-2">
            <Label htmlFor="descricaoInicial">
              Descrição detalhada (opcional)
            </Label>
            <Textarea
              id="descricaoInicial"
              rows={4}
              placeholder="Relate o ocorrido com o máximo de detalhes (local, vítimas, equipes acionadas, etc.)…"
              {...register("descricaoInicial")}
              {...atributosCampo("descricaoInicial")}
            />
            {erroCampo("descricaoInicial")}
          </div>
        </div>
      </CartaoSecao>

      <CartaoSecao titulo="Endereço da ocorrência">
        <div className="grid gap-4 sm:grid-cols-6">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="cep">CEP (opcional)</Label>
            <Input
              id="cep"
              placeholder="00000-000"
              {...register("cep")}
              {...atributosCampo("cep")}
            />
            {erroCampo("cep")}
          </div>
          <div className="space-y-2 sm:col-span-4">
            <Label htmlFor="logradouro">Logradouro (obrigatório)</Label>
            <Input
              id="logradouro"
              placeholder="Rua, avenida, rodovia…"
              {...register("logradouro")}
              {...atributosCampo("logradouro")}
            />
            {erroCampo("logradouro")}
          </div>
          <div className="space-y-2 sm:col-span-1">
            <Label htmlFor="numero">Número (opcional)</Label>
            <Input
              id="numero"
              {...register("numero")}
              {...atributosCampo("numero")}
            />
            {erroCampo("numero")}
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="complemento">Complemento (opcional)</Label>
            <Input
              id="complemento"
              {...register("complemento")}
              {...atributosCampo("complemento")}
            />
            {erroCampo("complemento")}
          </div>
          <div className="space-y-2 sm:col-span-3">
            <Label htmlFor="bairro">Bairro (obrigatório)</Label>
            <Input
              id="bairro"
              list="lista-bairros"
              {...register("bairro")}
              {...atributosCampo("bairro")}
            />
            {erroCampo("bairro")}
            <datalist id="lista-bairros">
              {BAIRROS.map((bairro) => (
                <option key={bairro} value={bairro} />
              ))}
            </datalist>
          </div>
          <div className="space-y-2 sm:col-span-4">
            <Label htmlFor="cidade">Cidade (obrigatório)</Label>
            <Input
              id="cidade"
              {...register("cidade")}
              {...atributosCampo("cidade")}
            />
            {erroCampo("cidade")}
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="uf">UF (obrigatório)</Label>
            <select
              id="uf"
              {...register("uf")}
              {...atributosCampo("uf")}
              className="h-10 w-full rounded-md border border-input bg-card px-3 focus-visible:ring-2 focus-visible:ring-ring"
            >
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
            {erroCampo("uf")}
          </div>
          <div className="space-y-2 sm:col-span-6">
            <Label htmlFor="pontoReferencia">
              Ponto de referência (opcional)
            </Label>
            <Input
              id="pontoReferencia"
              placeholder="Próximo ao posto, em frente à escola…"
              {...register("pontoReferencia")}
              {...atributosCampo("pontoReferencia")}
            />
            {erroCampo("pontoReferencia")}
          </div>
        </div>
      </CartaoSecao>

      <CartaoSecao
        titulo="Solicitante"
        descricao="Opcional — preencha quando a identificação estiver disponível."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="solicitanteNome">Nome (opcional)</Label>
            <Input
              id="solicitanteNome"
              {...register("solicitanteNome")}
              {...atributosCampo("solicitanteNome")}
            />
            {erroCampo("solicitanteNome")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="solicitanteTelefone">Telefone (opcional)</Label>
            <Input
              id="solicitanteTelefone"
              type="tel"
              inputMode="tel"
              placeholder="(00) 00000-0000"
              {...register("solicitanteTelefone")}
              {...atributosCampo("solicitanteTelefone")}
            />
            {erroCampo("solicitanteTelefone")}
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
              Viaturas (selecione ao menos uma)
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
                    <input
                      type="checkbox"
                      id={
                        viatura.id === VIATURAS[0].id
                          ? "viaturasIds"
                          : `viatura-${viatura.id}`
                      }
                      aria-describedby={
                        errors.viaturasIds ? "viaturasIds-erro" : undefined
                      }
                      checked={marcada}
                      onChange={() => alternar("viaturasIds", viatura.id)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">
                        {viatura.prefixo}
                      </span>
                      <span className="block break-words text-xs text-muted-foreground">
                        {viatura.tipo}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            {erroCampo("viaturasIds")}
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-foreground">
              Guarnição (selecione ao menos um bombeiro)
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
                    <input
                      type="checkbox"
                      id={
                        bombeiro.id === BOMBEIROS[0].id
                          ? "equipeIds"
                          : `bombeiro-${bombeiro.id}`
                      }
                      aria-describedby={
                        errors.equipeIds ? "equipeIds-erro" : undefined
                      }
                      checked={marcada}
                      onChange={() => alternar("equipeIds", bombeiro.id)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block break-words text-sm font-semibold text-foreground">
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
            {erroCampo("equipeIds")}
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
