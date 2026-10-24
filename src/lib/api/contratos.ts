import type { ErroValidacao } from "../domain/regras";
import type {
  AtendimentoAPH,
  Endereco,
  Gravidade,
  MarcadorTemporal,
  NaturezaOcorrencia,
  Ocorrencia,
  OrigemChamado,
  Solicitante,
  StatusOcorrencia,
  UsuarioSessao,
} from "../domain/types";

/**
 * Contratos de entrada e saída da API.
 *
 * Estes tipos descrevem exatamente o que o back-end definitivo precisa aceitar
 * e devolver. A documentação em prosa correspondente está em
 * `docs/api-contract.md`.
 */

/* -------------------------------------------------------------------------- */
/* Erros                                                                       */
/* -------------------------------------------------------------------------- */

export type CodigoErro =
  | "ACESSO_NEGADO"
  | "ERRO_INTERNO"
  | "CREDENCIAIS_INVALIDAS"
  | "NAO_AUTENTICADO"
  | "NAO_ENCONTRADO"
  | "DADOS_INVALIDOS"
  | "TRANSICAO_INVALIDA"
  | "FECHAMENTO_INCOMPLETO";

export interface CorpoErro {
  erro: {
    codigo: CodigoErro;
    mensagem: string;
    campos?: ErroValidacao[];
  };
}

/** Erro de negócio com o status HTTP que o back-end deve devolver. */
export class ErroApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: CodigoErro,
    mensagem: string,
    readonly campos?: ErroValidacao[],
  ) {
    super(mensagem);
    this.name = "ErroApi";
  }

  paraCorpo(): CorpoErro {
    return {
      erro: { codigo: this.codigo, mensagem: this.message, campos: this.campos },
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Autenticação                                                                */
/* -------------------------------------------------------------------------- */

export interface LoginRequest {
  /** Matrícula ou CPF do bombeiro de plantão. */
  identificador: string;
  senha: string;
}

export interface LoginResponse {
  token: string;
  usuario: UsuarioSessao;
}

/* -------------------------------------------------------------------------- */
/* Ocorrências                                                                 */
/* -------------------------------------------------------------------------- */

export interface CriarOcorrenciaRequest {
  origem: OrigemChamado;
  natureza: NaturezaOcorrencia;
  gravidade: Gravidade;
  titulo: string;
  descricaoInicial: string;
  solicitante?: Solicitante;
  endereco: Endereco;
  /** Ids das viaturas que estão saindo da garagem. */
  viaturasIds: string[];
  /** Ids dos bombeiros que compõem a guarnição. */
  equipeIds: string[];
}

export interface FiltrosOcorrencias {
  /** Busca livre por protocolo, título, bairro ou logradouro. */
  q?: string;
  status?: StatusOcorrencia;
  natureza?: NaturezaOcorrencia;
  bairro?: string;
  /** Data inicial (YYYY-MM-DD), inclusiva. */
  de?: string;
  /** Data final (YYYY-MM-DD), inclusiva. */
  ate?: string;
  comObito?: boolean;
  comApoioPolicial?: boolean;
  pagina?: number;
  porPagina?: number;
}

export interface ListaOcorrenciasResponse {
  dados: Ocorrencia[];
  total: number;
  pagina: number;
  porPagina: number;
}

export interface RegistrarMarcadorRequest {
  marcador: MarcadorTemporal;
  /** ISO-8601. Ausente, o servidor usa o instante da requisição. */
  registradoEm?: string;
}

/** O servidor preenche `assinadoEm` no momento do fechamento. */
export type FecharOcorrenciaRequest = Omit<AtendimentoAPH, "assinadoEm">;

/* -------------------------------------------------------------------------- */
/* Dashboard                                                                   */
/* -------------------------------------------------------------------------- */

export interface ContagemRotulada {
  chave: string;
  label: string;
  total: number;
}

export interface SerieDiaria {
  data: string;
  abertas: number;
  concluidas: number;
}

export interface DashboardResponse {
  totais: {
    emAndamento: number;
    aguardandoRelatorio: number;
    concluidas: number;
    noMes: number;
    comObito: number;
    comApoioPolicial: number;
  };
  tempoMedioRespostaMin: number | null;
  tempoMedioEmpenhoMin: number | null;
  porStatus: ContagemRotulada[];
  porNatureza: ContagemRotulada[];
  porOrigem: ContagemRotulada[];
  porBairro: ContagemRotulada[];
  porDia: SerieDiaria[];
}

export type { Ocorrencia, UsuarioSessao };
