import { NextResponse } from "next/server";
import { criarOcorrencia, listarOcorrencias } from "@/lib/mock/handlers";
import { obterRepositorioMemoria } from "@/lib/mock/repository";
import type {
  CriarOcorrenciaRequest,
  FiltrosOcorrencias,
} from "@/lib/api/contratos";
import type { NaturezaOcorrencia, StatusOcorrencia } from "@/lib/domain/types";
import { corpoJson, respostaDeErro, usuarioDaRequisicao } from "../_lib/http";

/** GET /api/ocorrencias — lista paginada com os filtros da busca avançada. */
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const filtros: FiltrosOcorrencias = {
      q: params.get("q") ?? undefined,
      status: (params.get("status") as StatusOcorrencia) ?? undefined,
      natureza: (params.get("natureza") as NaturezaOcorrencia) ?? undefined,
      bairro: params.get("bairro") ?? undefined,
      de: params.get("de") ?? undefined,
      ate: params.get("ate") ?? undefined,
      comObito: params.get("comObito") === "true",
      comApoioPolicial: params.get("comApoioPolicial") === "true",
      pagina: Number(params.get("pagina") ?? 1),
      porPagina: Number(params.get("porPagina") ?? 20),
    };

    return NextResponse.json(
      await listarOcorrencias(obterRepositorioMemoria(), filtros),
    );
  } catch (erro) {
    return respostaDeErro(erro);
  }
}

/** POST /api/ocorrencias — abre o chamado e despacha a guarnição. */
export async function POST(request: Request) {
  try {
    const usuario = usuarioDaRequisicao(request);
    const dados = await corpoJson<CriarOcorrenciaRequest>(request);
    const criada = await criarOcorrencia(
      obterRepositorioMemoria(),
      dados,
      usuario,
    );
    return NextResponse.json(criada, { status: 201 });
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
