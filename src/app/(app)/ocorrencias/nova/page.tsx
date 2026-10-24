import { GuardarPapel } from "@/components/sessao/guardar-papel";
import type { Metadata } from "next";
import { FormularioAbertura } from "./formulario-abertura";

export const metadata: Metadata = { title: "Nova ocorrência" };

export default function PaginaNovaOcorrencia() {
  return <GuardarPapel papel="PLANTONISTA"><FormularioAbertura /></GuardarPapel>;
}
