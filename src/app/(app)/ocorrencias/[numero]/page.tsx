import type { Metadata } from "next";
import { FichaOcorrencia } from "./ficha-ocorrencia";

interface Props {
  params: Promise<{ numero: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { numero } = await params;
  return { title: `Ocorrência ${numero}` };
}

export default async function PaginaFicha({ params }: Props) {
  const { numero } = await params;
  return <FichaOcorrencia numero={numero} />;
}
