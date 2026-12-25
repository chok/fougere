import { defineConfig } from 'vitest/config';

/** The packages are loaded as an app loads them, by Node: a second `@fougere/core` would hold registries nobody fills. */
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    server: { deps: { external: [/\/packages\/.*\/dist\//] } },
  },
});
