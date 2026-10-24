import {
  autenticar,
  criarOcorrencia,
  fecharOcorrencia,
  listarOcorrencias,
  obterDashboard,
  obterOcorrencia,
  registrarMarcador,
} from "../mock/handlers";
import { criarRepositorioLocalStorage } from "../mock/repository";
import type { Ocorrencia, UsuarioSessao } from "../domain/types";
import {
  ErroApi,
  type CorpoErro,
  type CriarOcorrenciaRequest,
  type DashboardResponse,
  type FecharOcorrenciaRequest,
  type FiltrosOcorrencias,
  type ListaOcorrenciasResponse,
  type LoginRequest,
  type LoginResponse,
  type RegistrarMarcadorRequest,
} from "./contratos";
import { lerSessao, expirarSessao } from "./sessao";

/**
 * Cliente único usado por todas as telas.
 *
 * Em `mock` (padrão) a chamada resolve localmente sobre o localStorage, usando
 * exatamente os mesmos handlers dos Route Handlers — a demo persiste e funciona
 * na Vercel, onde o estado em memória do servidor se perderia.
 *
 * Em `http` a mesma chamada vira uma requisição para o back-end real. Para
 * migrar basta configurar as variáveis de ambiente; nenhuma tela muda.
 *
 *   NEXT_PUBLIC_API_MODE=http
 *   NEXT_PUBLIC_API_BASE_URL=https://api.exemplo.gov.br
 */

// As variáveis são lidas pelo nome literal de propósito: é assim que o Next
// as substitui pelo valor no bundle em tempo de build. Acesso dinâmico
// (process.env[nome]) não é substituído e chegaria indefinido no navegador.
//
// O `||` aqui é intencional no lugar de `??`: um painel de deploy pode gravar
// a variável com string vazia, e vazio deve significar "não configurado".
const MODO =
  process.env.NEXT_PUBLIC_API_MODE?.trim() === "http" ? "http" : "mock";
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() || "/api";

/** Latência artificial para que os estados de carregamento fiquem visíveis. */
const LATENCIA_MOCK_MS = 220;

function repositorio() {
  if (typeof window === "undefined") {
    throw new ErroApi(
      500,
      "DADOS_INVALIDOS",
      "O cliente em modo mock só pode ser usado no navegador.",
    );
  }
  return criarRepositorioLocalStorage();
}

async function simularLatencia(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, LATENCIA_MOCK_MS));
}

function usuarioAtual(): UsuarioSessao {
  const sessao = lerSessao();
  if (!sessao) {
    throw new ErroApi(401, "NAO_AUTENTICADO", "Faça login para continuar.");
  }
  return sessao.usuario;
}

async function requisitar<T>(
  caminho: string,
  init?: RequestInit & { query?: Record<string, string | undefined> },
): Promise<T> {
  const url = new URL(`${BASE_URL}${caminho}`, window.location.origin);
  for (const [chave, valor] of Object.entries(init?.query ?? {})) {
    if (valor !== undefined && valor !== "") url.searchParams.set(chave, valor);
  }

  const resposta = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(lerSessao()?.token
        ? { Authorization: `Bearer ${lerSessao()!.token}` }
        : {}),
      ...init?.headers,
    },
  });

  if (!resposta.ok) {
    const corpo = (await resposta.json().catch(() => null)) as CorpoErro | null;
    if (resposta.status === 401 && caminho !== "/auth/login") expirarSessao();
    const mensagem = resposta.status === 403
      ? "Seu perfil não tem permissão para esta operação."
      : resposta.status === 401
        ? "Sessão inválida ou expirada. Faça login novamente."
        : "Falha na comunicação com o servidor.";
    throw new ErroApi(
      resposta.status,
      corpo?.erro?.codigo ?? "DADOS_INVALIDOS",
      corpo?.erro?.mensagem ?? mensagem,
      corpo?.erro?.campos,
    );
  }

  return (await resposta.json()) as T;
}

function paramsDeFiltros(filtros: FiltrosOcorrencias): Record<string, string | undefined> {
  return {
    q: filtros.q,
    status: filtros.status,
    natureza: filtros.natureza,
    bairro: filtros.bairro,
    de: filtros.de,
    ate: filtros.ate,
    comObito: filtros.comObito ? "true" : undefined,
    comApoioPolicial: filtros.comApoioPolicial ? "true" : undefined,
    pagina: String(filtros.pagina ?? 1),
    porPagina: String(filtros.porPagina ?? 20),
  };
}

export const api = {
  modo: MODO,

  async login(dados: LoginRequest): Promise<LoginResponse> {
    if (MODO === "http") {
      return requisitar<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify(dados),
      });
    }
    await simularLatencia();
    return autenticar(dados);
  },

  async listarOcorrencias(
    filtros: FiltrosOcorrencias = {},
  ): Promise<ListaOcorrenciasResponse> {
    if (MODO === "http") {
      return requisitar<ListaOcorrenciasResponse>("/ocorrencias", {
        query: paramsDeFiltros(filtros),
      });
    }
    await simularLatencia();
    return listarOcorrencias(repositorio(), filtros);
  },

  async obterOcorrencia(numero: string): Promise<Ocorrencia> {
    if (MODO === "http") {
      return requisitar<Ocorrencia>(`/ocorrencias/${encodeURIComponent(numero)}`);
    }
    await simularLatencia();
    return obterOcorrencia(repositorio(), numero);
  },

  async criarOcorrencia(dados: CriarOcorrenciaRequest): Promise<Ocorrencia> {
    if (MODO === "http") {
      return requisitar<Ocorrencia>("/ocorrencias", {
        method: "POST",
        body: JSON.stringify(dados),
      });
    }
    await simularLatencia();
    return criarOcorrencia(repositorio(), dados, usuarioAtual());
  },

  async registrarMarcador(
    numero: string,
    dados: RegistrarMarcadorRequest,
  ): Promise<Ocorrencia> {
    if (MODO === "http") {
      return requisitar<Ocorrencia>(
        `/ocorrencias/${encodeURIComponent(numero)}/marcadores`,
        { method: "POST", body: JSON.stringify(dados) },
      );
    }
    await simularLatencia();
    return registrarMarcador(repositorio(), numero, dados, usuarioAtual());
  },

  async fecharOcorrencia(
    numero: string,
    dados: FecharOcorrenciaRequest,
  ): Promise<Ocorrencia> {
    if (MODO === "http") {
      return requisitar<Ocorrencia>(
        `/ocorrencias/${encodeURIComponent(numero)}/fechamento`,
        { method: "POST", body: JSON.stringify(dados) },
      );
    }
    await simularLatencia();
    return fecharOcorrencia(repositorio(), numero, dados, usuarioAtual());
  },

  async obterDashboard(): Promise<DashboardResponse> {
    if (MODO === "http") return requisitar<DashboardResponse>("/dashboard");
    await simularLatencia();
    return obterDashboard(repositorio());
  },

  /** Exclusivo da demo: recarrega a massa de dados de exemplo. */
  async reiniciarDemo(): Promise<void> {
    if (MODO === "http") return;
    await repositorio().reiniciar();
  },
};
