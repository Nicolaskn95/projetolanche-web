import type { NextConfig } from "next";

import { padroesImagensRemotas } from "./src/utilitarios/imagens-remotas";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: padroesImagensRemotas(process.env.ARMAZENAMENTO_URL_PUBLICA),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
