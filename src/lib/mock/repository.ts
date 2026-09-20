import type { Ocorrencia } from "../domain/types";
import { gerarOcorrenciasSeed } from "./seed";

/**
 * Abstração de persistência do mock.
 *
 * A mesma lógica de negócio (`handlers.ts`) roda sobre duas implementações:
 *
 * - `criarRepositorioMemoria()` — usado pelos Route Handlers em `app/api/**`,
 *   que existem como contrato HTTP executável para o back-end definitivo.
 * - `criarRepositorioLocalStorage()` — usado pelo navegador, para que a demo
 *   mantenha os dados entre recarregamentos mesmo na Vercel, onde as funções
 *   serverless são stateless e um store em memória seria perdido.
 */
export interface OcorrenciaRepository {
  listarTodas(): Promise<Ocorrencia[]>;
  buscarPorNumero(numero: string): Promise<Ocorrencia | null>;
  salvar(ocorrencia: Ocorrencia): Promise<Ocorrencia>;
  substituirTodas(ocorrencias: Ocorrencia[]): Promise<void>;
  reiniciar(): Promise<void>;
}

const CHAVE_STORAGE = "cbm:ocorrencias:v1";

function ordenarPorAberturaDesc(ocorrencias: Ocorrencia[]): Ocorrencia[] {
  return [...ocorrencias].sort(
    (a, b) =>
      new Date(b.marcadores.abertura).getTime() -
      new Date(a.marcadores.abertura).getTime(),
  );
}

/* -------------------------------------------------------------------------- */
/* Memória (servidor)                                                          */
/* -------------------------------------------------------------------------- */

export function criarRepositorioMemoria(
  inicial?: Ocorrencia[],
): OcorrenciaRepository {
  let dados: Ocorrencia[] = inicial ?? gerarOcorrenciasSeed();

  return {
    async listarTodas() {
      return ordenarPorAberturaDesc(dados);
    },
    async buscarPorNumero(numero) {
      return dados.find((o) => o.numero === numero) ?? null;
    },
    async salvar(ocorrencia) {
      const indice = dados.findIndex((o) => o.id === ocorrencia.id);
      if (indice >= 0) dados[indice] = ocorrencia;
      else dados = [ocorrencia, ...dados];
      return ocorrencia;
    },
    async substituirTodas(ocorrencias) {
      dados = [...ocorrencias];
    },
    async reiniciar() {
      dados = gerarOcorrenciasSeed();
    },
  };
}

/**
 * Instância única por processo. Em produção serverless cada instância tem a
 * sua, e ela se perde em cold start — aceitável porque o papel destas rotas é
 * documentar o contrato, não guardar estado.
 */
let repositorioMemoriaCompartilhado: OcorrenciaRepository | null = null;

export function obterRepositorioMemoria(): OcorrenciaRepository {
  repositorioMemoriaCompartilhado ??= criarRepositorioMemoria();
  return repositorioMemoriaCompartilhado;
}

/* -------------------------------------------------------------------------- */
/* localStorage (navegador)                                                    */
/* -------------------------------------------------------------------------- */

export function criarRepositorioLocalStorage(): OcorrenciaRepository {
  function ler(): Ocorrencia[] {
    try {
      const bruto = window.localStorage.getItem(CHAVE_STORAGE);
      if (!bruto) {
        const semente = gerarOcorrenciasSeed();
        escrever(semente);
        return semente;
      }
      const dados = JSON.parse(bruto) as Ocorrencia[];
      return Array.isArray(dados) ? dados : [];
    } catch {
      // Janela anônima, storage bloqueado ou JSON corrompido: cai no seed.
      return gerarOcorrenciasSeed();
    }
  }

  function escrever(ocorrencias: Ocorrencia[]): void {
    try {
      window.localStorage.setItem(CHAVE_STORAGE, JSON.stringify(ocorrencias));
    } catch {
      // Sem espaço ou sem permissão: a sessão segue apenas em memória.
    }
  }

  return {
    async listarTodas() {
      return ordenarPorAberturaDesc(ler());
    },
    async buscarPorNumero(numero) {
      return ler().find((o) => o.numero === numero) ?? null;
    },
    async salvar(ocorrencia) {
      const dados = ler();
      const indice = dados.findIndex((o) => o.id === ocorrencia.id);
      if (indice >= 0) dados[indice] = ocorrencia;
      else dados.unshift(ocorrencia);
      escrever(dados);
      return ocorrencia;
    },
    async substituirTodas(ocorrencias) {
      escrever(ocorrencias);
    },
    async reiniciar() {
      escrever(gerarOcorrenciasSeed());
    },
  };
}
