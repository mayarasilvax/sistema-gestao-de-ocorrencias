import { NextResponse } from "next/server";
import { fecharOcorrencia } from "@/lib/mock/handlers";
import { obterRepositorioMemoria } from "@/lib/mock/repository";
import type { FecharOcorrenciaRequest } from "@/lib/api/contratos";
import { corpoJson, respostaDeErro, usuarioDaRequisicao } from "../../../_lib/http";

interface Contexto {
  params: Promise<{ numero: string }>;
}

/**
 * POST /api/ocorrencias/:numero/fechamento — preenchimento final obrigatório.
 * Devolve 422 com a lista de campos pendentes se a validação não passar.
 */
export async function POST(request: Request, { params }: Contexto) {
  try {
    const usuario = usuarioDaRequisicao(request);
    const { numero } = await params;
    const dados = await corpoJson<FecharOcorrenciaRequest>(request);
    return NextResponse.json(
      await fecharOcorrencia(obterRepositorioMemoria(), numero, dados, usuario),
    );
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
