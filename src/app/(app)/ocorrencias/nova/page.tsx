import type { Metadata } from "next";
import { FormularioAbertura } from "./formulario-abertura";

export const metadata: Metadata = { title: "Nova ocorrência" };

export default function PaginaNovaOcorrencia() {
  return <FormularioAbertura />;
}
