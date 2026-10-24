import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O pacote Azure inclui o servidor Next.js e as dependências rastreadas.
  output: process.env.AZURE_STANDALONE === "true" ? "standalone" : undefined,
  outputFileTracingRoot: process.cwd(),
  turbopack: { root: process.cwd() },
};

export default nextConfig;
