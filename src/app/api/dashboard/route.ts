import { NextResponse } from "next/server";
import { obterDashboard } from "@/lib/mock/handlers";
import { obterRepositorioMemoria } from "@/lib/mock/repository";
import { respostaDeErro } from "../_lib/http";

/** GET /api/dashboard — indicadores e séries para os gráficos. */
export async function GET() {
  try {
    return NextResponse.json(await obterDashboard(obterRepositorioMemoria()));
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
