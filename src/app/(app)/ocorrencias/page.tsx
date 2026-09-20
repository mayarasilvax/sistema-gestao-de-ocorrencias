import type { Metadata } from "next";
import { CentralOcorrencias } from "./central-ocorrencias";

export const metadata: Metadata = { title: "Central de ocorrências" };

export default function PaginaCentral() {
  return <CentralOcorrencias />;
}
