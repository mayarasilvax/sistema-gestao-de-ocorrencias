import type { Metadata } from "next";
import { FormularioLogin } from "./formulario-login";

export const metadata: Metadata = { title: "Acesso" };

export default function PaginaLogin() {
  return <FormularioLogin />;
}
