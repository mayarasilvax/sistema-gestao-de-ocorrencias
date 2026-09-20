import type { Metadata } from "next";
import { ConsultaAvancada } from "./consulta-avancada";

export const metadata: Metadata = { title: "Consulta de ocorrências" };

export default function PaginaConsulta() {
  return <ConsultaAvancada />;
}
