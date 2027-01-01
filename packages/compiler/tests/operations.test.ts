/**
 * A signature read from its source: a base a call builds gives its methods, an alias is read where it
 * is declared, and `undefined` is an absence where `null` is a value.
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HandlerOperations } from '../src/operation/HandlerOperations.js';
import { ScanContext } from '../src/source/ScanContext.js';

const operationsOf = (handler: string, name: string, root: string) => {
  const run = new ScanContext(root);

  return new HandlerOperations(
    run.classIn(handler),
    name,
    { collectorTypes: new Set(), configuredInputs: new Set() },
    run,
  ).read();
};

/** A mixin file plus a handler extending it — the smallest thing the parser reads. */
function fixture(mixinBody: string): { dir: string; handler: string } {
  const dir = mkdtempSync(join(tmpdir(), 'fougere-parser-'));
  mkdirSync(join(dir, 'handlers'), { recursive: true });
  writeFileSync(join(dir, 'prefab.ts'), mixinBody);
  writeFileSync(
    join(dir, 'handlers', 'ThingHandler.ts'),
    `import { Prefab } from '../prefab.js';\nexport default class ThingHandler extends Prefab() {}\n`,
  );

  return { dir, handler: join(dir, 'handlers', 'ThingHandler.ts') };
}

const bare = `
export function Prefab() {
  return class PrefabBase {
    async list(): Promise<unknown[]> { return []; }
    async findById(id: string): Promise<unknown> { return id; }
  };
}
`;

describe('a handler inheriting from a mixin', () => {
  const opsOf = async (input: string) => {
    const { dir, handler } = fixture(input);
    try {
      return [...(await operationsOf(handler, 'ThingHandler', dir)).keys()].sort();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };

  it('finds the ops when the mixin returns the class bare', async () => {
    expect(await opsOf(bare)).toEqual(['findById', 'list']);
  });
});

describe('checked parameter types', () => {
  it('resolves a type alias and treats undefined as absence', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fougere-checked-parser-'));
    const handler = join(dir, 'AccountHandler.ts');
    writeFileSync(
      join(dir, 'identity.ts'),
      `
      export class User { id!: string }
      export type CurrentUser = User | undefined;
    `,
    );
    writeFileSync(
      handler,
      `
      import type { CurrentUser, User } from './identity.js';

      export default class AccountHandler {
        async concise(user?: User): Promise<User | undefined> { return user; }
        async aliased(user: CurrentUser): Promise<User | undefined> { return user; }
        async semantics(requiredNullable: string | null, optional?: string, optionalNullable?: string | null) {
          return { requiredNullable, optional, optionalNullable };
        }
      }
    `,
    );

    try {
      const methods = [
        ...(await operationsOf(handler, 'AccountHandler', dir)).values(),
      ].map(({ signature }) => signature!);
      for (const name of ['concise', 'aliased']) {
        const method = methods.find((candidate) => candidate.name === name);
        expect(method?.params[0]).toMatchObject({
          name: 'user',
          type: { name: 'User' },
          optional: true,
        });
        expect(method?.returnType).toMatchObject({ name: 'User', undefined: true });
      }

      const semantics = methods.find((candidate) => candidate.name === 'semantics');
      expect(semantics?.params).toMatchObject([
        { name: 'requiredNullable', type: { name: 'string', nullable: true } },
        { name: 'optional', type: { name: 'string' }, optional: true },
        {
          name: 'optionalNullable',
          type: { name: 'string', nullable: true },
          optional: true,
        },
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
