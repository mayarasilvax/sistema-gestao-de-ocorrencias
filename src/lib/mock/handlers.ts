import {
  BOMBEIROS,
  MARCADOR_LABEL,
  NATUREZA_LABEL,
  ORIGEM_LABEL,
  STATUS_LABEL,
  VIATURAS,
} from "../domain/catalogos";
import {
  gerarProtocolo,
  podeFechar,
  podeRegistrarMarcador,
  tempoDeResposta,
  tempoTotalEmpenho,
  validarFechamento,
} from "../domain/regras";
import type {
  NaturezaOcorrencia,
  Ocorrencia,
  OrigemChamado,
  RegistroAuditoria,
  StatusOcorrencia,
  UsuarioSessao,
} from "../domain/types";
import {
  ErroApi,
  type ContagemRotulada,
  type CriarOcorrenciaRequest,
  type DashboardResponse,
  type FecharOcorrenciaRequest,
  type FiltrosOcorrencias,
  type ListaOcorrenciasResponse,
  type LoginRequest,
  type LoginResponse,
  type RegistrarMarcadorRequest,
} from "../api/contratos";
import type { OcorrenciaRepository } from "./repository";

/**
 * Lógica de negócio do mock, escrita uma única vez.
 *
 * Os Route Handlers (`app/api/**`) montam estas funções sobre um repositório em
 * memória; o cliente do navegador monta as MESMAS funções sobre localStorage.
 * Assim não existe regra duplicada entre servidor e cliente, e o back-end
 * definitivo tem um único lugar para consultar o comportamento esperado.
 */

const SENHA_MINIMA = 4;

function agoraIso(): string {
  return new Date().toISOString();
}

function novoId(prefixo: string): string {
  return `${prefixo}-${Math.random().toString(36).slice(2, 10)}`;
}

function registrar(
  ocorrencia: Ocorrencia,
  acao: RegistroAuditoria["acao"],
  descricao: string,
  usuario: UsuarioSessao,
): RegistroAuditoria {
  return {
    id: novoId(`${ocorrencia.numero}-aud`),
    acao,
    descricao,
    usuarioMatricula: usuario.matricula,
    usuarioNome: usuario.nome,
    registradoEm: agoraIso(),
  };
}

/* -------------------------------------------------------------------------- */
/* Autenticação                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Login mockado: valida contra o catálogo de bombeiros do quartel.
 * O back-end definitivo deve trocar isto por verificação real de credenciais.
 */
export function autenticar({
  identificador,
  senha,
}: LoginRequest): LoginResponse {
  const chave = identificador?.trim().replace(/\D/g, "") ?? "";
  const bombeiro = BOMBEIROS.find((b) => b.matricula === chave);

  if (!bombeiro || (senha?.length ?? 0) < SENHA_MINIMA) {
    throw new ErroApi(
      401,
      "CREDENCIAIS_INVALIDAS",
      "Matrícula ou senha inválida.",
    );
  }

  const usuario: UsuarioSessao = {
    matricula: bombeiro.matricula,
    nome: bombeiro.nome,
    patente: bombeiro.patente,
    quartel: "3º Batalhão de Bombeiros Militar",
  };

  return { token: `mock.${bombeiro.matricula}.${Date.now()}`, usuario };
}

/* -------------------------------------------------------------------------- */
/* Consulta                                                                    */
/* -------------------------------------------------------------------------- */

function correspondeBusca(ocorrencia: Ocorrencia, termo: string): boolean {
  const alvo = [
    ocorrencia.numero,
    ocorrencia.titulo,
    ocorrencia.descricaoInicial,
    ocorrencia.endereco.bairro,
    ocorrencia.endereco.logradouro,
    ocorrencia.endereco.cidade,
  ]
    .join(" ")
    .toLowerCase();
  return alvo.includes(termo.toLowerCase());
}

function temApoioPolicial(ocorrencia: Ocorrencia): boolean {
  return (ocorrencia.aph?.orgaosApoio ?? []).some((orgao) =>
    orgao.toLowerCase().includes("polícia"),
  );
}

export async function listarOcorrencias(
  repo: OcorrenciaRepository,
  filtros: FiltrosOcorrencias = {},
): Promise<ListaOcorrenciasResponse> {
  const {
    q,
    status,
    natureza,
    bairro,
    de,
    ate,
    comObito,
    comApoioPolicial,
    pagina = 1,
    porPagina = 20,
  } = filtros;

  let dados = await repo.listarTodas();

  if (q?.trim()) dados = dados.filter((o) => correspondeBusca(o, q.trim()));
  if (status) dados = dados.filter((o) => o.status === status);
  if (natureza) dados = dados.filter((o) => o.natureza === natureza);
  if (bairro) {
    dados = dados.filter(
      (o) => o.endereco.bairro.toLowerCase() === bairro.toLowerCase(),
    );
  }
  if (de) {
    const limite = new Date(`${de}T00:00:00`).getTime();
    dados = dados.filter(
      (o) => new Date(o.marcadores.abertura).getTime() >= limite,
    );
  }
  if (ate) {
    const limite = new Date(`${ate}T23:59:59.999`).getTime();
    dados = dados.filter(
      (o) => new Date(o.marcadores.abertura).getTime() <= limite,
    );
  }
  if (comObito) dados = dados.filter((o) => o.aph?.houveObito === true);
  if (comApoioPolicial) dados = dados.filter(temApoioPolicial);

  const total = dados.length;
  const inicio = (pagina - 1) * porPagina;

  return {
    dados: dados.slice(inicio, inicio + porPagina),
    total,
    pagina,
    porPagina,
  };
}

export async function obterOcorrencia(
  repo: OcorrenciaRepository,
  numero: string,
): Promise<Ocorrencia> {
  const ocorrencia = await repo.buscarPorNumero(numero);
  if (!ocorrencia) {
    throw new ErroApi(
      404,
      "NAO_ENCONTRADO",
      `Nenhuma ocorrência encontrada com o protocolo ${numero}.`,
    );
  }
  return ocorrencia;
}

/* -------------------------------------------------------------------------- */
/* Abertura                                                                    */
/* -------------------------------------------------------------------------- */

export async function criarOcorrencia(
  repo: OcorrenciaRepository,
  dados: CriarOcorrenciaRequest,
  usuario: UsuarioSessao,
): Promise<Ocorrencia> {
  const campos = [];
  if (!dados.titulo?.trim()) {
    campos.push({ campo: "titulo", mensagem: "Informe o título da ocorrência." });
  }
  if (!dados.endereco?.logradouro?.trim()) {
    campos.push({ campo: "endereco.logradouro", mensagem: "Informe o logradouro." });
  }
  if (!dados.endereco?.bairro?.trim()) {
    campos.push({ campo: "endereco.bairro", mensagem: "Informe o bairro." });
  }
  if ((dados.viaturasIds?.length ?? 0) === 0) {
    campos.push({ campo: "viaturasIds", mensagem: "Selecione ao menos uma viatura." });
  }
  if (campos.length > 0) {
    throw new ErroApi(422, "DADOS_INVALIDOS", "Dados de abertura incompletos.", campos);
  }

  const existentes = await repo.listarTodas();
  const numero = gerarProtocolo(existentes.map((o) => o.numero));
  const abertura = agoraIso();

  const ocorrencia: Ocorrencia = {
    id: `oco-${numero}`,
    numero,
    status: "EM_ANDAMENTO",
    origem: dados.origem,
    natureza: dados.natureza,
    gravidade: dados.gravidade,
    titulo: dados.titulo.trim(),
    descricaoInicial: dados.descricaoInicial?.trim() ?? "",
    solicitante: dados.solicitante,
    endereco: dados.endereco,
    viaturas: VIATURAS.filter((v) => dados.viaturasIds.includes(v.id)),
    equipe: BOMBEIROS.filter((b) => dados.equipeIds.includes(b.id)),
    marcadores: { abertura },
    auditoria: [],
    criadoPor: usuario.matricula,
    criadoEm: abertura,
    atualizadoEm: abertura,
  };

  ocorrencia.auditoria = [
    registrar(ocorrencia, "ABERTURA", "Ocorrência aberta e guarnição despachada.", usuario),
  ];

  return repo.salvar(ocorrencia);
}

/* -------------------------------------------------------------------------- */
/* Marcadores temporais                                                        */
/* -------------------------------------------------------------------------- */

export async function registrarMarcador(
  repo: OcorrenciaRepository,
  numero: string,
  { marcador, registradoEm }: RegistrarMarcadorRequest,
  usuario: UsuarioSessao,
): Promise<Ocorrencia> {
  const ocorrencia = await obterOcorrencia(repo, numero);

  if (!podeRegistrarMarcador(ocorrencia, marcador)) {
    throw new ErroApi(
      409,
      "TRANSICAO_INVALIDA",
      `Não é possível registrar "${MARCADOR_LABEL[marcador]}" neste momento.`,
    );
  }

  const instante = registradoEm ?? agoraIso();
  const atualizada: Ocorrencia = {
    ...ocorrencia,
    marcadores: { ...ocorrencia.marcadores, [marcador]: instante },
    atualizadoEm: agoraIso(),
  };

  // A guarnição voltou: a ficha passa a aguardar o relatório final.
  if (marcador === "chegadaQuartel") {
    atualizada.status = "AGUARDANDO_RELATORIO";
  }

  atualizada.auditoria = [
    ...ocorrencia.auditoria,
    registrar(
      atualizada,
      "MARCADOR_TEMPORAL",
      `${MARCADOR_LABEL[marcador]} registrada via rádio.`,
      usuario,
    ),
  ];

  return repo.salvar(atualizada);
}

/* -------------------------------------------------------------------------- */
/* Fechamento                                                                  */
/* -------------------------------------------------------------------------- */

export async function fecharOcorrencia(
  repo: OcorrenciaRepository,
  numero: string,
  dados: FecharOcorrenciaRequest,
  usuario: UsuarioSessao,
): Promise<Ocorrencia> {
  const ocorrencia = await obterOcorrencia(repo, numero);

  if (!podeFechar(ocorrencia)) {
    throw new ErroApi(
      409,
      "TRANSICAO_INVALIDA",
      ocorrencia.status === "CONCLUIDA"
        ? "Esta ocorrência já foi concluída."
        : "A guarnição ainda não regressou ao quartel.",
    );
  }

  const validacao = validarFechamento(dados);
  if (!validacao.valido) {
    throw new ErroApi(
      422,
      "FECHAMENTO_INCOMPLETO",
      "Preencha todos os campos obrigatórios antes de concluir.",
      validacao.erros,
    );
  }

  const atualizada: Ocorrencia = {
    ...ocorrencia,
    status: "CONCLUIDA",
    aph: { ...dados, assinadoEm: agoraIso() },
    atualizadoEm: agoraIso(),
  };

  atualizada.auditoria = [
    ...ocorrencia.auditoria,
    registrar(
      atualizada,
      "FECHAMENTO",
      "Preenchimento final validado e ocorrência concluída.",
      usuario,
    ),
  ];

  return repo.salvar(atualizada);
}

/* -------------------------------------------------------------------------- */
/* Dashboard                                                                   */
/* -------------------------------------------------------------------------- */

function contarPor<T extends string>(
  ocorrencias: Ocorrencia[],
  extrair: (o: Ocorrencia) => T,
  rotular: (chave: T) => string,
): ContagemRotulada[] {
  const mapa = new Map<T, number>();
  for (const ocorrencia of ocorrencias) {
    const chave = extrair(ocorrencia);
    mapa.set(chave, (mapa.get(chave) ?? 0) + 1);
  }
  return [...mapa.entries()]
    .map(([chave, total]) => ({ chave, label: rotular(chave), total }))
    .sort((a, b) => b.total - a.total);
}

function media(valores: number[]): number | null {
  if (valores.length === 0) return null;
  return Math.round(valores.reduce((s, v) => s + v, 0) / valores.length);
}

function chaveDia(iso: string): string {
  return iso.slice(0, 10);
}

const DIAS_NO_GRAFICO = 30;

export async function obterDashboard(
  repo: OcorrenciaRepository,
): Promise<DashboardResponse> {
  const todas = await repo.listarTodas();
  const agora = new Date();
  const inicioDoMes = new Date(agora.getFullYear(), agora.getMonth(), 1);

  const concluidas = todas.filter((o) => o.status === "CONCLUIDA");

  // Série diária dos últimos 30 dias, incluindo dias sem ocorrência.
  const porDia = Array.from({ length: DIAS_NO_GRAFICO }, (_, indice) => {
    const dia = new Date(
      agora.getFullYear(),
      agora.getMonth(),
      agora.getDate() - (DIAS_NO_GRAFICO - 1 - indice),
    );
    const chave = chaveDia(dia.toISOString());
    const doDia = todas.filter((o) => chaveDia(o.marcadores.abertura) === chave);
    return {
      data: chave,
      abertas: doDia.length,
      concluidas: doDia.filter((o) => o.status === "CONCLUIDA").length,
    };
  });

  return {
    totais: {
      emAndamento: todas.filter((o) => o.status === "EM_ANDAMENTO").length,
      aguardandoRelatorio: todas.filter(
        (o) => o.status === "AGUARDANDO_RELATORIO",
      ).length,
      concluidas: concluidas.length,
      noMes: todas.filter(
        (o) => new Date(o.marcadores.abertura) >= inicioDoMes,
      ).length,
      comObito: todas.filter((o) => o.aph?.houveObito === true).length,
      comApoioPolicial: todas.filter(temApoioPolicial).length,
    },
    tempoMedioRespostaMin: media(
      todas.map(tempoDeResposta).filter((v): v is number => v !== null),
    ),
    tempoMedioEmpenhoMin: media(
      todas.map(tempoTotalEmpenho).filter((v): v is number => v !== null),
    ),
    porStatus: contarPor<StatusOcorrencia>(
      todas,
      (o) => o.status,
      (chave) => STATUS_LABEL[chave],
    ),
    porNatureza: contarPor<NaturezaOcorrencia>(
      todas,
      (o) => o.natureza,
      (chave) => NATUREZA_LABEL[chave],
    ),
    porOrigem: contarPor<OrigemChamado>(
      todas,
      (o) => o.origem,
      (chave) => ORIGEM_LABEL[chave],
    ),
    porBairro: contarPor<string>(
      todas,
      (o) => o.endereco.bairro,
      (chave) => chave,
    ).slice(0, 6),
    porDia,
  };
}
