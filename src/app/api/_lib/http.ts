import { NextResponse } from "next/server";
import { BOMBEIROS } from "@/lib/domain/catalogos";
import type { UsuarioSessao } from "@/lib/domain/types";
import { ErroApi } from "@/lib/api/contratos";

/**
 * Utilitários compartilhados pelos Route Handlers.
 *
 * Estas rotas existem como contrato HTTP executável: elas descrevem, em código
 * rodando, exatamente o que o back-end definitivo precisa expor. O estado fica
 * em memória de propósito — o objetivo aqui é o formato, não a persistência.
 */

export function respostaDeErro(erro: unknown): NextResponse {
  if (erro instanceof ErroApi) {
    return NextResponse.json(erro.paraCorpo(), { status: erro.status });
  }

  console.error("Erro não tratado no handler:", erro);
  return NextResponse.json(
    { erro: { codigo: "DADOS_INVALIDOS", mensagem: "Erro inesperado." } },
    { status: 500 },
  );
}

/**
 * Resolve o bombeiro autenticado a partir do header Authorization.
 *
 * O token de mock tem o formato `mock.<matricula>.<timestamp>`. No back-end
 * definitivo isto vira a validação de um JWT assinado.
 */
export function usuarioDaRequisicao(request: Request): UsuarioSessao {
  const header = request.headers.get("authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  const matricula = token.split(".")[1];
  const bombeiro = BOMBEIROS.find((b) => b.matricula === matricula);

  if (!bombeiro) {
    throw new ErroApi(401, "NAO_AUTENTICADO", "Sessão inválida ou expirada.");
  }

  return {
    matricula: bombeiro.matricula,
    nome: bombeiro.nome,
    patente: bombeiro.patente,
    quartel: "3º Batalhão de Bombeiros Militar",
  };
}

export async function corpoJson<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new ErroApi(400, "DADOS_INVALIDOS", "Corpo da requisição inválido.");
  }
}
