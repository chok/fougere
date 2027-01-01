import { defineConfig } from 'oxlint';

/** Rules of the enabled plugins that report code this repo writes on purpose: an entity is data, so it spreads. */
const NOT_A_FAULT_HERE = [
  'no-control-regex',
  'typescript/no-base-to-string',
  'typescript/no-duplicate-type-constituents',
  'typescript/no-meaningless-void-operator',
  'typescript/no-misused-spread',
  'typescript/no-redundant-type-constituents',
  'typescript/no-this-alias',
  'typescript/no-unsafe-declaration-merging',
  'typescript/require-array-sort-compare',
  'typescript/restrict-template-expressions',
  'typescript/unbound-method',
  'unicorn/no-empty-file',
  'unicorn/no-new-array',
  'vitest/expect-expect',
  'vitest/no-conditional-expect',
  'vitest/no-conditional-tests',
  'vitest/no-disabled-tests',
  'vitest/require-mock-type-parameters',
  'vitest/require-to-throw-message',
  'vitest/valid-title',
];

export default defineConfig({
  ignorePatterns: [
    '.claude/**',
    'tools/oxlint/anti-slop/**',
    'packages/cli/tests/fixtures-shell',
  ],
  plugins: ['typescript', 'unicorn', 'oxc', 'import', 'vitest'],
  options: { denyWarnings: true },
  jsPlugins: [{ name: 'anti-slop', specifier: './tools/oxlint/anti-slop/index.ts' }],
  categories: { correctness: 'error' },
  rules: {
    ...Object.fromEntries(NOT_A_FAULT_HERE.map((rule) => [rule, 'off'])),
    'no-unused-vars': [
      'error',
      {
        args: 'all',
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrors: 'all',
      },
    ],
    eqeqeq: ['error', 'always', { null: 'ignore' }],
    'no-self-compare': 'error',
    'no-throw-literal': 'error',
    'no-var': 'error',
    'prefer-const': 'error',
    'preserve-caught-error': 'error',
    'import/no-duplicates': 'error',
    'unicorn/no-useless-switch-case': 'error',
    'unicorn/prefer-node-protocol': 'error',
    'typescript/await-thenable': 'error',
    'typescript/no-floating-promises': 'error',
    'typescript/no-import-type-side-effects': 'error',
    'typescript/no-misused-promises': ['error', { checksVoidReturn: false }],
    'vitest/no-focused-tests': 'error',
    'vitest/no-identical-title': 'error',
    'vitest/valid-expect': ['error', { maxArgs: 2 }],
    'typescript/array-type': ['error', { default: 'array' }],
    'anti-slop/no-module-mocking': 'error',
    'anti-slop/no-reflect-apply': 'error',
    'anti-slop/no-reflect-get': 'error',
    'anti-slop/no-unknown-type-aliases': 'error',
    'anti-slop/no-widen-then-assert': 'error',
    'anti-slop/require-blank-line-before-return': 'error',
  },
  overrides: [
    {
      // `then` in `Format` is the JSON Schema keyword it emits, never a thenable.
      files: [
        'packages/schema/src/lib/Format.ts',
        'packages/schema/src/axis/shape/ShapeFormat.ts',
      ],
      rules: { 'unicorn/no-thenable': 'off' },
    },
    {
      // A parameter of a scanned fixture is what the scan reads: its name is the contract under test.
      files: ['**/tests/fixtures*/**'],
      rules: { 'no-unused-vars': ['error', { args: 'none' }] },
    },
    {
      // `checkDoors` registers the tests that run its methods.
      files: ['packages/testing/src/check/DoorsCheck.ts'],
      rules: { 'vitest/no-standalone-expect': 'off' },
    },
    {
      // The panel's page is a script in a string: running it is what the test is for.
      files: ['packages/calls/tests/page.test.ts'],
      rules: { 'typescript/no-implied-eval': 'off' },
    },
  ],
});
