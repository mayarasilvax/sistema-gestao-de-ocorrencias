import type { Metadata } from "next";
import { PainelIndicadores } from "./painel-indicadores";

export const metadata: Metadata = { title: "Dashboard" };

export default function PaginaDashboard() {
  return <PainelIndicadores />;
}
