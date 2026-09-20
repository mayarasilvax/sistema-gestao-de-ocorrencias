import {
  BAIRROS,
  BOMBEIROS,
  HOSPITAIS,
  MATERIAIS,
  ORGAOS_APOIO,
  VIATURAS,
} from "../domain/catalogos";
import type {
  Gravidade,
  NaturezaOcorrencia,
  Ocorrencia,
  OrigemChamado,
  StatusOcorrencia,
  Vitima,
} from "../domain/types";

/**
 * Massa de dados de demonstração.
 *
 * É gerada por um PRNG com semente fixa para que o dashboard, os gráficos e as
 * buscas mostrem sempre o mesmo conjunto — o que torna a demo previsível e
 * facilita conferir o comportamento das telas.
 */

/** mulberry32: PRNG determinístico e suficientemente bom para dados fake. */
function criarRng(semente: number) {
  let estado = semente;
  return function rng() {
    estado |= 0;
    estado = (estado + 0x6d2b79f5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = criarRng(20260920);

function escolher<T>(itens: readonly T[]): T {
  return itens[Math.floor(rng() * itens.length)];
}

function escolherVarios<T>(itens: readonly T[], quantidade: number): T[] {
  const copia = [...itens];
  const saida: T[] = [];
  for (let i = 0; i < quantidade && copia.length > 0; i += 1) {
    saida.push(copia.splice(Math.floor(rng() * copia.length), 1)[0]);
  }
  return saida;
}

function inteiro(min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function somarMinutos(base: Date, minutos: number): Date {
  return new Date(base.getTime() + minutos * 60000);
}

const NATUREZAS: NaturezaOcorrencia[] = [
  "INCENDIO_RESIDENCIAL",
  "INCENDIO_VEICULAR",
  "INCENDIO_VEGETACAO",
  "RESGATE_VEICULAR",
  "ATENDIMENTO_PRE_HOSPITALAR",
  "SALVAMENTO_ALTURA",
  "SALVAMENTO_AQUATICO",
  "CAPTURA_ANIMAL",
  "PRODUTO_PERIGOSO",
  "DESABAMENTO",
  "OUTROS",
];

/** Pesos para que incêndio e APH dominem, como acontece na prática. */
const PESOS_NATUREZA: NaturezaOcorrencia[] = [
  ...Array<NaturezaOcorrencia>(6).fill("ATENDIMENTO_PRE_HOSPITALAR"),
  ...Array<NaturezaOcorrencia>(5).fill("RESGATE_VEICULAR"),
  ...Array<NaturezaOcorrencia>(4).fill("INCENDIO_RESIDENCIAL"),
  ...Array<NaturezaOcorrencia>(3).fill("INCENDIO_VEGETACAO"),
  ...Array<NaturezaOcorrencia>(2).fill("INCENDIO_VEICULAR"),
  ...Array<NaturezaOcorrencia>(2).fill("CAPTURA_ANIMAL"),
  "SALVAMENTO_ALTURA",
  "SALVAMENTO_AQUATICO",
  "PRODUTO_PERIGOSO",
  "DESABAMENTO",
  "OUTROS",
];

const ORIGENS: OrigemChamado[] = ["RADIO", "TELEFONE", "PRESENCIAL", "APP_190"];
const GRAVIDADES: Gravidade[] = ["BAIXA", "MEDIA", "ALTA", "CRITICA"];

const LOGRADOUROS = [
  "Rua das Acácias",
  "Avenida Brasil",
  "Rua São João",
  "Avenida Getúlio Vargas",
  "Rua XV de Novembro",
  "Rodovia BR-050, km 42",
  "Rua Projetada B",
  "Avenida das Nações",
  "Travessa Santo Antônio",
];

const TITULOS: Record<NaturezaOcorrencia, string[]> = {
  INCENDIO_RESIDENCIAL: [
    "Incêndio em residência",
    "Princípio de incêndio em cozinha",
    "Incêndio em apartamento",
  ],
  INCENDIO_VEICULAR: ["Incêndio em automóvel", "Incêndio em motocicleta"],
  INCENDIO_VEGETACAO: ["Incêndio em vegetação", "Queimada em terreno baldio"],
  RESGATE_VEICULAR: [
    "Colisão entre veículos",
    "Capotamento com vítima presa",
    "Atropelamento",
  ],
  ATENDIMENTO_PRE_HOSPITALAR: [
    "Mal súbito em via pública",
    "Queda de própria altura",
    "Crise convulsiva",
    "Parada cardiorrespiratória",
  ],
  SALVAMENTO_ALTURA: ["Resgate em telhado", "Tentativa de autoextermínio"],
  SALVAMENTO_AQUATICO: ["Afogamento em represa", "Resgate em córrego"],
  CAPTURA_ANIMAL: [
    "Animal em situação de risco",
    "Captura de enxame de abelhas",
    "Serpente em residência",
  ],
  PRODUTO_PERIGOSO: ["Vazamento de GLP", "Derramamento de combustível"],
  DESABAMENTO: ["Desabamento de muro", "Queda de estrutura"],
  OUTROS: ["Vistoria preventiva", "Apoio a órgão público"],
};

const RELATOS: string[] = [
  "Guarnição deslocou-se ao local indicado e encontrou a situação já controlada por populares. Realizado rescaldo, isolamento da área e orientação aos moradores antes do regresso ao quartel.",
  "Ao chegar ao local, a equipe constatou a vítima consciente e orientada. Foram aplicados os protocolos de atendimento pré-hospitalar, com imobilização e transporte até a unidade de saúde de referência.",
  "Equipe atuou no combate direto às chamas com linha de mangueira, contendo a propagação para as edificações vizinhas. Após o controle total, foi feito o rescaldo e a área entregue ao proprietário.",
  "Realizado o desencarceramento da vítima com uso de equipamento hidráulico. A vítima foi estabilizada e encaminhada ao hospital com apoio da Polícia Militar na sinalização da via.",
  "Animal retirado do local inseguro e devolvido ao habitat apropriado, sem registro de feridos. Área vistoriada e liberada.",
  "Guarnição realizou o isolamento da área e a contenção do vazamento com material absorvente. Concessionária acionada para o reparo definitivo da rede.",
];

interface ParametrosSeed {
  /** Quantidade de ocorrências geradas. */
  total?: number;
  /** Janela, em dias, para trás a partir de hoje. */
  janelaDias?: number;
  referencia?: Date;
}

export function gerarOcorrenciasSeed({
  total = 58,
  janelaDias = 85,
  referencia = new Date(),
}: ParametrosSeed = {}): Ocorrencia[] {
  const ocorrencias: Ocorrencia[] = [];
  const sequenciaPorMes = new Map<string, number>();

  for (let i = 0; i < total; i += 1) {
    // Distribui no passado; as últimas do laço ficam próximas de "agora".
    const diasAtras = Math.round((janelaDias * (total - 1 - i)) / (total - 1));
    const abertura = somarMinutos(
      new Date(
        referencia.getFullYear(),
        referencia.getMonth(),
        referencia.getDate() - diasAtras,
        inteiro(0, 23),
        inteiro(0, 59),
      ),
      0,
    );

    // Só as ocorrências mais recentes continuam abertas.
    let status: StatusOcorrencia = "CONCLUIDA";
    if (diasAtras === 0) {
      status = escolher<StatusOcorrencia>([
        "EM_ANDAMENTO",
        "EM_ANDAMENTO",
        "AGUARDANDO_RELATORIO",
        "CONCLUIDA",
      ]);
    } else if (diasAtras <= 2) {
      status = escolher<StatusOcorrencia>([
        "AGUARDANDO_RELATORIO",
        "CONCLUIDA",
        "CONCLUIDA",
      ]);
    }

    const natureza = escolher(PESOS_NATUREZA);
    const chaveMes = `${abertura.getFullYear()}-${String(abertura.getMonth() + 1).padStart(2, "0")}`;
    const sequencial = (sequenciaPorMes.get(chaveMes) ?? 0) + 1;
    sequenciaPorMes.set(chaveMes, sequencial);

    const numero = `${chaveMes}-${String(sequencial).padStart(4, "0")}`;
    const equipe = escolherVarios(BOMBEIROS, inteiro(3, 5));
    const comandante = equipe[0] ?? BOMBEIROS[0];

    // Marcadores encadeados: cada um depende do anterior.
    const saidaGaragem = somarMinutos(abertura, inteiro(1, 6));
    const chegadaLocal = somarMinutos(saidaGaragem, inteiro(4, 26));
    const regresso = somarMinutos(chegadaLocal, inteiro(15, 130));
    const chegadaQuartel = somarMinutos(regresso, inteiro(5, 30));

    const temTodosMarcadores = status !== "EM_ANDAMENTO";
    const parcial = status === "EM_ANDAMENTO" ? inteiro(1, 2) : 4;

    const houveVitimas =
      natureza === "ATENDIMENTO_PRE_HOSPITALAR" ||
      natureza === "RESGATE_VEICULAR"
        ? rng() > 0.1
        : rng() > 0.72;

    const vitimas: Vitima[] = [];
    if (houveVitimas) {
      const quantidade = inteiro(1, natureza === "RESGATE_VEICULAR" ? 3 : 2);
      for (let v = 0; v < quantidade; v += 1) {
        const sorteio = rng();
        const estado =
          sorteio > 0.94
            ? "OBITO"
            : sorteio > 0.6
              ? "FERIDA_GRAVE"
              : sorteio > 0.25
                ? "FERIDA_LEVE"
                : "ILESA";
        vitimas.push({
          id: `${numero}-vit-${v + 1}`,
          idade: inteiro(3, 88),
          sexo: rng() > 0.5 ? "M" : "F",
          estado,
          hospitalDestino:
            estado === "FERIDA_GRAVE" || estado === "FERIDA_LEVE"
              ? escolher(HOSPITAIS)
              : undefined,
        });
      }
    }

    const houveObito = vitimas.some((v) => v.estado === "OBITO");
    const hospitaisDestino = Array.from(
      new Set(
        vitimas
          .map((v) => v.hospitalDestino)
          .filter((h): h is string => Boolean(h)),
      ),
    );
    const houveApoioExterno = houveObito || rng() > 0.55;
    const orgaosApoio = houveApoioExterno
      ? Array.from(
          new Set([
            "Polícia Militar",
            ...(houveObito ? ["IML"] : []),
            ...escolherVarios(ORGAOS_APOIO, inteiro(0, 2)),
          ]),
        )
      : [];

    const materiais = escolherVarios(MATERIAIS, inteiro(1, 4)).map(
      (material, indice) => ({
        id: `${numero}-mat-${indice + 1}`,
        nome: material.nome,
        unidade: material.unidade,
        quantidade:
          material.unidade === "L" ? inteiro(20, 4000) : inteiro(1, 6),
      }),
    );

    const ocorrencia: Ocorrencia = {
      id: `oco-${numero}`,
      numero,
      status,
      origem: escolher(ORIGENS),
      natureza,
      gravidade: houveObito
        ? "CRITICA"
        : vitimas.some((v) => v.estado === "FERIDA_GRAVE")
          ? "ALTA"
          : escolher(GRAVIDADES),
      titulo: escolher(TITULOS[natureza]),
      descricaoInicial:
        "Chamado recebido pelo plantonista com solicitação de envio imediato de guarnição ao endereço informado.",
      solicitante: {
        nome: rng() > 0.4 ? "Solicitante não identificado" : undefined,
        telefone: rng() > 0.5 ? `(34) 9${inteiro(1000, 9999)}-${inteiro(1000, 9999)}` : undefined,
      },
      endereco: {
        logradouro: escolher(LOGRADOUROS),
        numero: String(inteiro(10, 2400)),
        bairro: escolher(BAIRROS),
        cidade: "Uberlândia",
        uf: "MG",
        pontoReferencia: rng() > 0.6 ? "Próximo ao posto de combustível" : undefined,
      },
      viaturas: escolherVarios(VIATURAS, inteiro(1, 2)),
      equipe,
      marcadores: {
        abertura: abertura.toISOString(),
        saidaGaragem:
          temTodosMarcadores || parcial >= 1 ? saidaGaragem.toISOString() : undefined,
        chegadaLocal:
          temTodosMarcadores || parcial >= 2 ? chegadaLocal.toISOString() : undefined,
        regresso: temTodosMarcadores ? regresso.toISOString() : undefined,
        chegadaQuartel: temTodosMarcadores ? chegadaQuartel.toISOString() : undefined,
      },
      aph:
        status === "CONCLUIDA"
          ? {
              houveVitimas,
              vitimas,
              houveObito,
              houveEncaminhamentoHospitalar: hospitaisDestino.length > 0,
              hospitaisDestino,
              houveApoioExterno,
              orgaosApoio,
              materiaisUtilizados: materiais,
              nenhumMaterialUtilizado: false,
              relatoFinal: escolher(RELATOS),
              responsavelMatricula: comandante.matricula,
              responsavelNome: comandante.nome,
              assinadoEm: somarMinutos(chegadaQuartel, inteiro(10, 90)).toISOString(),
            }
          : undefined,
      auditoria: [
        {
          id: `${numero}-aud-1`,
          acao: "ABERTURA",
          descricao: "Ocorrência aberta a partir do chamado recebido.",
          usuarioMatricula: comandante.matricula,
          usuarioNome: comandante.nome,
          registradoEm: abertura.toISOString(),
        },
      ],
      criadoPor: comandante.matricula,
      criadoEm: abertura.toISOString(),
      atualizadoEm: (temTodosMarcadores ? chegadaQuartel : chegadaLocal).toISOString(),
    };

    ocorrencias.push(ocorrencia);
  }

  // Mais recentes primeiro, que é como as telas listam.
  return ocorrencias.sort(
    (a, b) =>
      new Date(b.marcadores.abertura).getTime() -
      new Date(a.marcadores.abertura).getTime(),
  );
}

export { NATUREZAS };
