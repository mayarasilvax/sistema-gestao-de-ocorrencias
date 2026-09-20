import { NextResponse } from "next/server";
import { autenticar } from "@/lib/mock/handlers";
import type { LoginRequest } from "@/lib/api/contratos";
import { corpoJson, respostaDeErro } from "../../_lib/http";

/** POST /api/auth/login — autentica o bombeiro de plantão. */
export async function POST(request: Request) {
  try {
    const dados = await corpoJson<LoginRequest>(request);
    return NextResponse.json(autenticar(dados));
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
