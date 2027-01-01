import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The two modules only a running Nuxt answers, `#imports` of a page and `nitropack/runtime` of its server. */
export default defineConfig({
  test: { testTimeout: 20_000 },
  resolve: {
    alias: {
      '#imports': here('./tests/runtime/imports.ts'),
      'nitropack/runtime': here('./tests/runtime/nitro.ts'),
    },
  },
});
