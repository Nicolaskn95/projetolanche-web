import path from 'node:path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// O mutator roda `npm test` dentro de target/mutation-workers/, numa arvore de links
// simbolicos para o projeto em que so o arquivo mutado e uma copia. Para o teste carregar a
// copia mutada, e nao o original:
// - o alias `@/` parte da pasta onde o comando roda, e nao do arquivo de configuracao;
// - os links simbolicos sao mantidos (preserveSymlinks). Sem isso o Vite troca cada link
//   pelo caminho real, fora da pasta do worker, e nenhum teste carrega no worker: todo
//   mutante aparecia como "morto" sem que um teste tivesse falhado de verdade.
const raiz = process.cwd();

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.join(raiz, 'src') },
    preserveSymlinks: true,
  },
  test: {
    include: ['test/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['test/apoio/configuracao.ts'],
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    // O conferir.sh poe 1 ao rodar o mutator, que ja executa varios npm test em paralelo.
    ...(process.env.MAX_WORKERS_TESTE ? { maxWorkers: Number(process.env.MAX_WORKERS_TESTE) } : {}),
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/contratos/**'],
      reporter: ['text', 'lcov'],
      reportsDirectory: 'coverage',
    },
  },
});
