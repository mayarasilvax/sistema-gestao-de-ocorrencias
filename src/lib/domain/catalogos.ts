import type {
  EstadoVitima,
  Gravidade,
  NaturezaOcorrencia,
  OrigemChamado,
  StatusOcorrencia,
} from "./types";

/**
 * Catálogos estáticos do MVP.
 *
 * No sistema definitivo estes valores virão do back-end (tabelas de domínio).
 * Enquanto isso ficam aqui para manter os rótulos consistentes entre as telas.
 */

export const STATUS_LABEL: Record<StatusOcorrencia, string> = {
  EM_ANDAMENTO: "Em andamento",
  AGUARDANDO_RELATORIO: "Aguardando relatório",
  CONCLUIDA: "Concluída",
};

export const ORIGEM_LABEL: Record<OrigemChamado, string> = {
  RADIO: "Rádio",
  TELEFONE: "Telefone",
  PRESENCIAL: "Presencial",
  APP_190: "Aplicativo 190",
};

export const NATUREZA_LABEL: Record<NaturezaOcorrencia, string> = {
  INCENDIO_RESIDENCIAL: "Incêndio residencial",
  INCENDIO_VEICULAR: "Incêndio veicular",
  INCENDIO_VEGETACAO: "Incêndio em vegetação",
  RESGATE_VEICULAR: "Resgate veicular",
  ATENDIMENTO_PRE_HOSPITALAR: "Atendimento pré-hospitalar",
  SALVAMENTO_ALTURA: "Salvamento em altura",
  SALVAMENTO_AQUATICO: "Salvamento aquático",
  CAPTURA_ANIMAL: "Captura de animal",
  PRODUTO_PERIGOSO: "Produto perigoso",
  DESABAMENTO: "Desabamento",
  OUTROS: "Outros",
};

export const GRAVIDADE_LABEL: Record<Gravidade, string> = {
  BAIXA: "Baixa",
  MEDIA: "Média",
  ALTA: "Alta",
  CRITICA: "Crítica",
};

export const ESTADO_VITIMA_LABEL: Record<EstadoVitima, string> = {
  ILESA: "Ilesa",
  FERIDA_LEVE: "Ferida leve",
  FERIDA_GRAVE: "Ferida grave",
  OBITO: "Óbito",
};

export const MARCADOR_LABEL = {
  saidaGaragem: "Saída da garagem",
  chegadaLocal: "Chegada ao local",
  regresso: "Regresso do local",
  chegadaQuartel: "Chegada ao quartel",
} as const;

/** Ordem em que os marcadores podem ser registrados. */
export const ORDEM_MARCADORES = [
  "saidaGaragem",
  "chegadaLocal",
  "regresso",
  "chegadaQuartel",
] as const;

export const VIATURAS = [
  { id: "vtr-01", prefixo: "ABT-01", tipo: "Auto Bomba Tanque" },
  { id: "vtr-02", prefixo: "ABT-02", tipo: "Auto Bomba Tanque" },
  { id: "vtr-03", prefixo: "ASE-01", tipo: "Auto Salvamento e Escada" },
  { id: "vtr-04", prefixo: "UR-01", tipo: "Unidade de Resgate" },
  { id: "vtr-05", prefixo: "UR-02", tipo: "Unidade de Resgate" },
  { id: "vtr-06", prefixo: "AT-01", tipo: "Auto Tanque" },
  { id: "vtr-07", prefixo: "ABTF-01", tipo: "Auto Bomba Tanque Florestal" },
];

export const BOMBEIROS = [
  { id: "bm-01", matricula: "101234", nome: "Cap. Ana Ribeiro", patente: "Capitã" },
  { id: "bm-02", matricula: "101235", nome: "Ten. Marcos Dias", patente: "Tenente" },
  { id: "bm-03", matricula: "101236", nome: "Sgt. Paulo Teixeira", patente: "Sargento" },
  { id: "bm-04", matricula: "101237", nome: "Cb. Juliana Alves", patente: "Cabo" },
  { id: "bm-05", matricula: "101238", nome: "Sd. Rafael Moura", patente: "Soldado" },
  { id: "bm-06", matricula: "101239", nome: "Sd. Camila Nunes", patente: "Soldado" },
  { id: "bm-07", matricula: "101240", nome: "Sgt. Diego Farias", patente: "Sargento" },
  { id: "bm-08", matricula: "101241", nome: "Cb. Bruno Carvalho", patente: "Cabo" },
];

export const HOSPITAIS = [
  "Hospital Municipal Central",
  "Hospital de Urgências",
  "Santa Casa de Misericórdia",
  "UPA Zona Norte",
  "UPA Zona Sul",
  "Hospital Regional",
  "Pronto-Socorro Municipal",
];

export const ORGAOS_APOIO = [
  "Polícia Militar",
  "Polícia Civil",
  "SAMU",
  "Defesa Civil",
  "Guarda Municipal",
  "Concessionária de Energia",
  "Concessionária de Água",
  "IML",
  "Conselho Tutelar",
];

export const MATERIAIS = [
  { nome: "Mangueira de 1½\"", unidade: "un" },
  { nome: "Mangueira de 2½\"", unidade: "un" },
  { nome: "Água", unidade: "L" },
  { nome: "LGE (espuma)", unidade: "L" },
  { nome: "Extintor PQS", unidade: "un" },
  { nome: "Colar cervical", unidade: "un" },
  { nome: "Prancha rígida", unidade: "un" },
  { nome: "Kit de curativos", unidade: "un" },
  { nome: "Oxigênio", unidade: "L" },
  { nome: "Desencarcerador", unidade: "un" },
  { nome: "Corda de salvamento", unidade: "un" },
];

export const BAIRROS = [
  "Centro",
  "Jardim América",
  "Vila Nova",
  "Bela Vista",
  "Santa Mônica",
  "Parque Industrial",
  "São Cristóvão",
  "Boa Esperança",
];

export const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"] as const;
