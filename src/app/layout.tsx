import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ProvedorSessao } from "@/components/sessao/provedor-sessao";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Corpo de Bombeiros · Gestor de Ocorrências",
    template: "%s · Gestor de Ocorrências",
  },
  description:
    "Sistema integrado de registro e consulta de ocorrências do Corpo de Bombeiros.",
};

export const viewport: Viewport = {
  themeColor: "#b02318",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${jetBrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ProvedorSessao>{children}</ProvedorSessao>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
