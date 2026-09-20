import { NextResponse } from "next/server";
import { registrarMarcador } from "@/lib/mock/handlers";
import { obterRepositorioMemoria } from "@/lib/mock/repository";
import type { RegistrarMarcadorRequest } from "@/lib/api/contratos";
import { corpoJson, respostaDeErro, usuarioDaRequisicao } from "../../../_lib/http";

interface Contexto {
  params: Promise<{ numero: string }>;
}

/** POST /api/ocorrencias/:numero/marcadores — registra um horário via rádio. */
export async function POST(request: Request, { params }: Contexto) {
  try {
    const usuario = usuarioDaRequisicao(request);
    const { numero } = await params;
    const dados = await corpoJson<RegistrarMarcadorRequest>(request);
    return NextResponse.json(
      await registrarMarcador(obterRepositorioMemoria(), numero, dados, usuario),
    );
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
