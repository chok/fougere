/** What a project adds to its Vitest configuration stands beside what Fougere needs there. */
import { describe, expect, it } from 'vitest';
import { TestConfig } from '../src/config/TestConfig.js';
import { CrossingsReporter } from '../src/fault/CrossingsReporter.js';

const project = {
  root: '/shop',
  fronds: 'fronds',
  aliases: { '@fronds/cart': '/shop/fronds/cart' },
  isSplit: false,
  hasPlatform: false,
};
const settingsOf = (added: Record<string, unknown>, facts = {}) =>
  new TestConfig({ ...project, ...facts }, added).settings() as {
    resolve: { alias: unknown; dedupe: string[] };
    test: {
      include: string[];
      provide: unknown;
      reporters?: unknown[];
      projects: { test: { name: string } }[];
      testTimeout: number;
    };
  };

describe('the Vitest configuration of a project', () => {
  it('keeps the fronds reachable beside aliases of its own, written as an object or a list', () => {
    expect(
      settingsOf({ resolve: { alias: { mine: '/lib' }, dedupe: ['react'] } }).resolve,
    ).toMatchObject({
      alias: { '@fronds/cart': '/shop/fronds/cart', mine: '/lib' },
      dedupe: ['graphql', 'react'],
    });
    expect(
      settingsOf({ resolve: { alias: [{ find: 'mine', replacement: '/lib' }] } }).resolve
        .alias,
    ).toEqual(
      expect.arrayContaining([
        { find: 'mine', replacement: '/lib' },
        { find: '@fronds/cart', replacement: '/shop/fronds/cart' },
      ]),
    );
  });

  it('provides what it provides, and what Fougere reads', () => {
    expect(
      settingsOf({ test: { provide: { region: 'eu' } } }, { hasPlatform: true }).test
        .provide,
    ).toEqual({ region: 'eu', fougerePlatform: true });
  });

  it('runs the tests of the fronds where the project keeps them', () => {
    expect(settingsOf({}, { fronds: 'domains' }).test.include).toEqual([
      'tests/**/*.test.ts',
      'domains/*/tests/**/*.test.ts',
    ]);
  });

  it('runs `tests/` a second time split, one reporter named or several', () => {
    const { projects, reporters } = settingsOf(
      { test: { reporters: 'dot' } },
      { isSplit: true },
    ).test;

    expect(projects.map(({ test }) => test.name)).toEqual(['monolith', 'split']);
    expect(reporters).toEqual(['dot', expect.any(CrossingsReporter)]);
    expect(
      settingsOf({ test: { reporters: ['dot', 'json'] } }, { isSplit: true }).test
        .reporters,
    ).toHaveLength(3);
    expect(settingsOf({}, { isSplit: true }).test.reporters).toHaveLength(2);
  });

  it('lets a project change the rest', () => {
    expect(settingsOf({ test: { testTimeout: 5 } }).test.testTimeout).toBe(5);
  });
});
