/**
 * Modelo de domínio do Gestor de Ocorrências do Corpo de Bombeiros.
 *
 * Estes tipos são a fonte da verdade compartilhada entre o front-end e o
 * back-end que ainda será desenvolvido. O contrato HTTP correspondente está
 * documentado em `docs/api-contract.md`.
 */

/**
 * Ciclo de vida da ocorrência:
 *
 *   EM_ANDAMENTO ──► AGUARDANDO_RELATORIO ──► CONCLUIDA
 *
 * - EM_ANDAMENTO: nasce aqui, no momento da abertura do chamado.
 * - AGUARDANDO_RELATORIO: as viaturas regressaram ao quartel.
 * - CONCLUIDA: o preenchimento final (APH) foi validado por completo.
 */
export type StatusOcorrencia =
  | "EM_ANDAMENTO"
  | "AGUARDANDO_RELATORIO"
  | "CONCLUIDA";

export type OrigemChamado = "RADIO" | "TELEFONE" | "PRESENCIAL" | "APP_190";

export type NaturezaOcorrencia =
  | "INCENDIO_RESIDENCIAL"
  | "INCENDIO_VEICULAR"
  | "INCENDIO_VEGETACAO"
  | "RESGATE_VEICULAR"
  | "ATENDIMENTO_PRE_HOSPITALAR"
  | "SALVAMENTO_ALTURA"
  | "SALVAMENTO_AQUATICO"
  | "CAPTURA_ANIMAL"
  | "PRODUTO_PERIGOSO"
  | "DESABAMENTO"
  | "OUTROS";

export type Gravidade = "BAIXA" | "MEDIA" | "ALTA" | "CRITICA";

export interface Endereco {
  cep?: string;
  logradouro: string;
  numero?: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  uf: string;
  pontoReferencia?: string;
}

export interface Solicitante {
  nome?: string;
  telefone?: string;
}

export interface Viatura {
  id: string;
  prefixo: string;
  tipo: string;
}

export interface Bombeiro {
  id: string;
  matricula: string;
  nome: string;
  patente: string;
}

/**
 * Marcadores temporais registrados via rádio pelo plantonista.
 * Todos em ISO-8601. `abertura` é preenchido automaticamente na criação.
 */
export interface MarcadoresTemporais {
  abertura: string;
  saidaGaragem?: string;
  chegadaLocal?: string;
  regresso?: string;
  chegadaQuartel?: string;
}

export type MarcadorTemporal = keyof Omit<MarcadoresTemporais, "abertura">;

export type EstadoVitima =
  | "ILESA"
  | "FERIDA_LEVE"
  | "FERIDA_GRAVE"
  | "OBITO";

export interface Vitima {
  cpf?: string;
  rg?: string;
  id: string;
  nome?: string;
  idade?: number;
  sexo?: "M" | "F" | "NAO_INFORMADO";
  estado: EstadoVitima;
  hospitalDestino?: string;
}

export interface MaterialUtilizado {
  id: string;
  nome: string;
  quantidade: number;
  unidade: string;
}

/**
 * Preenchimento final obrigatório. A ocorrência só chega a CONCLUIDA
 * quando este bloco passa em `validarFechamento`.
 */
export interface AtendimentoAPH {
  houveVitimas: boolean;
  vitimas: Vitima[];
  houveObito: boolean;
  houveEncaminhamentoHospitalar: boolean;
  hospitaisDestino: string[];
  houveApoioExterno: boolean;
  orgaosApoio: string[];
  /** Campos legados opcionais, mantidos para leitura de ocorrências antigas. */
  materiaisUtilizados?: MaterialUtilizado[];
  nenhumMaterialUtilizado?: boolean;
  relatoFinal: string;
  responsavelMatricula: string;
  responsavelNome: string;
  assinadoEm: string;
}

export type AcaoAuditoria =
  | "ABERTURA"
  | "MARCADOR_TEMPORAL"
  | "EDICAO"
  | "FECHAMENTO";

/** Trilha de segurança: quem abriu, alterou ou fechou cada ficha. */
export interface RegistroAuditoria {
  id: string;
  acao: AcaoAuditoria;
  descricao: string;
  usuarioMatricula: string;
  usuarioNome: string;
  registradoEm: string;
}

export interface Ocorrencia {
  id: string;
  /** Protocolo sequencial no padrão AAAA-MM-NNNN. Ex.: 2026-09-0001 */
  numero: string;
  status: StatusOcorrencia;
  origem: OrigemChamado;
  natureza: NaturezaOcorrencia;
  gravidade: Gravidade;
  titulo: string;
  descricaoInicial: string;
  solicitante?: Solicitante;
  endereco: Endereco;
  viaturas: Viatura[];
  equipe: Bombeiro[];
  marcadores: MarcadoresTemporais;
  aph?: AtendimentoAPH;
  auditoria: RegistroAuditoria[];
  criadoPor: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface UsuarioSessao {
  papel?: "PLANTONISTA" | "BOMBEIRO";
  matricula: string;
  nome: string;
  patente: string;
  quartel: string;
}
