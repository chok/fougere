import { defineConfig } from 'vitest/config';

/** The files share the one database each server is given: one drops a table while another reads the list. */
const isOnServer = ['FOUGERE_TEST_PG', 'FOUGERE_TEST_MYSQL', 'FOUGERE_TEST_MSSQL'].some(
  (name) => process.env[name],
);

export default defineConfig({
  test: { include: ['tests/**/*.test.ts'], fileParallelism: !isOnServer },
});
