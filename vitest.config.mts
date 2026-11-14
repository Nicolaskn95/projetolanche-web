import path from 'node:path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// O alias `@/` e resolvido a partir da pasta onde o comando roda (e nao do arquivo de
// configuracao), para que o mutator, que executa `npm test` dentro de uma copia da arvore,
// teste a copia mutada e nao o original.
const raiz = process.cwd();

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.join(raiz, 'src') },
  },
  test: {
    include: ['test/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['test/apoio/configuracao.ts'],
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/contratos/**'],
      reporter: ['text', 'lcov'],
      reportsDirectory: 'coverage',
    },
  },
});
