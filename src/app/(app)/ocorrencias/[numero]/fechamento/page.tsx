import { GuardarPapel } from "@/components/sessao/guardar-papel";
import type { Metadata } from "next";
import { FormularioFechamento } from "./formulario-fechamento";

interface Props {
  params: Promise<{ numero: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { numero } = await params;
  return { title: `Fechamento ${numero}` };
}

export default async function PaginaFechamento({ params }: Props) {
  const { numero } = await params;
  return <GuardarPapel papel="BOMBEIRO"><FormularioFechamento numero={numero} /></GuardarPapel>;
}
