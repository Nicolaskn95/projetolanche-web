import { withMd } from "@affordances/md/next";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Páginas públicas também em markdown para agentes de IA (contratos/decisoes/affordances-md.md).
export default withMd(nextConfig);
