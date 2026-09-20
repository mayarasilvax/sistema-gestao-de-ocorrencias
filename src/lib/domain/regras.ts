import { ORDEM_MARCADORES } from "./catalogos";
import type {
  AtendimentoAPH,
  MarcadorTemporal,
  Ocorrencia,
  StatusOcorrencia,
} from "./types";

/**
 * Regras de negócio do domínio.
 *
 * Tudo aqui é puro e sem dependência de I/O, justamente para poder ser
 * reaproveitado (ou reimplementado 1:1) pelo back-end definitivo.
 */

export interface ErroValidacao {
  campo: string;
  mensagem: string;
}

export interface ResultadoValidacao {
  valido: boolean;
  erros: ErroValidacao[];
}

/* -------------------------------------------------------------------------- */
/* Protocolo                                                                   */
/* -------------------------------------------------------------------------- */

const PADRAO_PROTOCOLO = /^(\d{4})-(\d{2})-(\d{4})$/;

/**
 * Gera o próximo protocolo no padrão AAAA-MM-NNNN, com sequencial reiniciado
 * a cada mês. Ex.: a primeira ocorrência de setembro/2026 é `2026-09-0001`.
 */
export function gerarProtocolo(
  numerosExistentes: string[],
  referencia: Date = new Date(),
): string {
  const ano = referencia.getFullYear();
  const mes = String(referencia.getMonth() + 1).padStart(2, "0");
  const prefixo = `${ano}-${mes}`;

  const maiorSequencial = numerosExistentes.reduce((maior, numero) => {
    const partes = PADRAO_PROTOCOLO.exec(numero);
    if (!partes) return maior;
    if (`${partes[1]}-${partes[2]}` !== prefixo) return maior;
    return Math.max(maior, Number(partes[3]));
  }, 0);

  return `${prefixo}-${String(maiorSequencial + 1).padStart(4, "0")}`;
}

export function ehProtocoloValido(numero: string): boolean {
  return PADRAO_PROTOCOLO.test(numero.trim());
}

/* -------------------------------------------------------------------------- */
/* Máquina de estados                                                          */
/* -------------------------------------------------------------------------- */

const TRANSICOES: Record<StatusOcorrencia, StatusOcorrencia[]> = {
  EM_ANDAMENTO: ["AGUARDANDO_RELATORIO"],
  AGUARDANDO_RELATORIO: ["CONCLUIDA"],
  CONCLUIDA: [],
};

export function podeTransicionar(
  de: StatusOcorrencia,
  para: StatusOcorrencia,
): boolean {
  return TRANSICOES[de].includes(para);
}

/**
 * Um marcador só pode ser registrado se ainda não existir e se todos os
 * anteriores da sequência já tiverem sido preenchidos — não dá para registrar
 * "chegada ao local" antes da "saída da garagem".
 */
export function podeRegistrarMarcador(
  ocorrencia: Ocorrencia,
  marcador: MarcadorTemporal,
): boolean {
  if (ocorrencia.status === "CONCLUIDA") return false;
  if (ocorrencia.marcadores[marcador]) return false;

  const indice = ORDEM_MARCADORES.indexOf(marcador);
  return ORDEM_MARCADORES.slice(0, indice).every(
    (anterior) => Boolean(ocorrencia.marcadores[anterior]),
  );
}

/** O próximo marcador pendente na sequência, ou `null` se todos já existem. */
export function proximoMarcadorPendente(
  ocorrencia: Ocorrencia,
): MarcadorTemporal | null {
  return (
    ORDEM_MARCADORES.find((m) => !ocorrencia.marcadores[m]) ?? null
  );
}

/* -------------------------------------------------------------------------- */
/* Validação do fechamento obrigatório                                         */
/* -------------------------------------------------------------------------- */

const TAMANHO_MINIMO_RELATO = 30;

/**
 * Trava do botão "Concluir": bloqueia o fechamento enquanto faltarem os dados
 * obrigatórios de vítimas, óbito, encaminhamento hospitalar, apoio de outros
 * órgãos, materiais gastos ou o relato assinado.
 */
export function validarFechamento(
  aph: Partial<AtendimentoAPH> | undefined,
): ResultadoValidacao {
  const erros: ErroValidacao[] = [];

  if (!aph) {
    return {
      valido: false,
      erros: [{ campo: "aph", mensagem: "O preenchimento final é obrigatório." }],
    };
  }

  if (typeof aph.houveVitimas !== "boolean") {
    erros.push({
      campo: "houveVitimas",
      mensagem: "Informe se houve vítimas.",
    });
  } else if (aph.houveVitimas && (aph.vitimas?.length ?? 0) === 0) {
    erros.push({
      campo: "vitimas",
      mensagem: "Cadastre ao menos uma vítima.",
    });
  }

  if (typeof aph.houveObito !== "boolean") {
    erros.push({ campo: "houveObito", mensagem: "Informe se houve óbito." });
  } else if (
    aph.houveObito &&
    !(aph.vitimas ?? []).some((v) => v.estado === "OBITO")
  ) {
    erros.push({
      campo: "vitimas",
      mensagem: "Marque como óbito a vítima correspondente.",
    });
  }

  if (typeof aph.houveEncaminhamentoHospitalar !== "boolean") {
    erros.push({
      campo: "houveEncaminhamentoHospitalar",
      mensagem: "Informe se houve encaminhamento hospitalar.",
    });
  } else if (
    aph.houveEncaminhamentoHospitalar &&
    (aph.hospitaisDestino?.length ?? 0) === 0
  ) {
    erros.push({
      campo: "hospitaisDestino",
      mensagem: "Informe para qual hospital a vítima foi encaminhada.",
    });
  }

  if (typeof aph.houveApoioExterno !== "boolean") {
    erros.push({
      campo: "houveApoioExterno",
      mensagem: "Informe se houve apoio da Polícia Militar ou de outros órgãos.",
    });
  } else if (aph.houveApoioExterno && (aph.orgaosApoio?.length ?? 0) === 0) {
    erros.push({
      campo: "orgaosApoio",
      mensagem: "Selecione ao menos um órgão de apoio.",
    });
  }

  const temMateriais = (aph.materiaisUtilizados?.length ?? 0) > 0;
  if (!temMateriais && !aph.nenhumMaterialUtilizado) {
    erros.push({
      campo: "materiaisUtilizados",
      mensagem:
        "Relacione os materiais gastos ou marque que nenhum foi utilizado.",
    });
  }
  if (temMateriais && aph.nenhumMaterialUtilizado) {
    erros.push({
      campo: "materiaisUtilizados",
      mensagem:
        "Não é possível declarar materiais e marcar que nenhum foi utilizado.",
    });
  }

  const relato = aph.relatoFinal?.trim() ?? "";
  if (relato.length < TAMANHO_MINIMO_RELATO) {
    erros.push({
      campo: "relatoFinal",
      mensagem: `O relato final deve ter ao menos ${TAMANHO_MINIMO_RELATO} caracteres.`,
    });
  }

  if (!aph.responsavelMatricula?.trim()) {
    erros.push({
      campo: "responsavelMatricula",
      mensagem: "O relato precisa ser assinado pelo bombeiro responsável.",
    });
  }

  return { valido: erros.length === 0, erros };
}

/** A ficha só aceita fechamento depois que a guarnição regressa ao quartel. */
export function podeFechar(ocorrencia: Ocorrencia): boolean {
  return ocorrencia.status === "AGUARDANDO_RELATORIO";
}

/* -------------------------------------------------------------------------- */
/* Métricas derivadas                                                          */
/* -------------------------------------------------------------------------- */

function diferencaEmMinutos(inicio?: string, fim?: string): number | null {
  if (!inicio || !fim) return null;
  const ms = new Date(fim).getTime() - new Date(inicio).getTime();
  return ms >= 0 ? Math.round(ms / 60000) : null;
}

/** Tempo entre a abertura do chamado e a chegada da guarnição ao local. */
export function tempoDeResposta(ocorrencia: Ocorrencia): number | null {
  return diferencaEmMinutos(
    ocorrencia.marcadores.abertura,
    ocorrencia.marcadores.chegadaLocal,
  );
}

/** Tempo total entre a abertura e o regresso ao quartel. */
export function tempoTotalEmpenho(ocorrencia: Ocorrencia): number | null {
  return diferencaEmMinutos(
    ocorrencia.marcadores.abertura,
    ocorrencia.marcadores.chegadaQuartel,
  );
}

/** Tempo que a guarnição permaneceu atuando no local. */
export function tempoNoLocal(ocorrencia: Ocorrencia): number | null {
  return diferencaEmMinutos(
    ocorrencia.marcadores.chegadaLocal,
    ocorrencia.marcadores.regresso,
  );
}
