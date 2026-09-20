import { NextResponse } from "next/server";
import { obterOcorrencia } from "@/lib/mock/handlers";
import { obterRepositorioMemoria } from "@/lib/mock/repository";
import { respostaDeErro } from "../../_lib/http";

interface Contexto {
  params: Promise<{ numero: string }>;
}

/** GET /api/ocorrencias/:numero — ficha completa pelo protocolo. */
export async function GET(_request: Request, { params }: Contexto) {
  try {
    const { numero } = await params;
    return NextResponse.json(
      await obterOcorrencia(obterRepositorioMemoria(), numero),
    );
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
