import { withMd } from "@affordances/md/next";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Páginas públicas também em markdown para agentes de IA, só fora de produção
// (contratos/decisoes/affordances-md.md; mesma condição de `agentesMdAtivo`).
export default process.env.NODE_ENV === "production" ? nextConfig : withMd(nextConfig);
