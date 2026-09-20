import { NextResponse } from "next/server";
import {
  BAIRROS,
  BOMBEIROS,
  HOSPITAIS,
  MATERIAIS,
  ORGAOS_APOIO,
  VIATURAS,
} from "@/lib/domain/catalogos";

/** GET /api/catalogos — tabelas de domínio usadas pelos formulários. */
export async function GET() {
  return NextResponse.json({
    viaturas: VIATURAS,
    bombeiros: BOMBEIROS,
    hospitais: HOSPITAIS,
    orgaosApoio: ORGAOS_APOIO,
    materiais: MATERIAIS,
    bairros: BAIRROS,
  });
}
