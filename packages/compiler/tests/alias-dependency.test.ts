/** An alias of a port asks for the port: the key is read where the alias is declared. */
import { afterAll, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { keyOf } from '@fougere/core/descriptor';
import { Asked } from '../src/source/Asked.js';
import { ScanRun } from '../src/source/ScanRun.js';

describe('a constructor asking through an alias', () => {
  const dir = mkdtempSync(join(import.meta.dirname, 'tmp-alias-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('asks for what the alias names', async () => {
    const file = join(dir, 'Keeper.ts');
    writeFileSync(file, `
      import type { Emit, Repository } from '@fougere/core';
      class Line {}
      type Log = Emit<Line>;
      export default class Keeper {
        constructor(private log: Log, private lines: Repository<Line>) {}
      }
    `);

    expect((await new Asked(new ScanRun(dir).classIn(file)).dependencies()).map(keyOf)).toEqual(['Emit<Line>', 'Repository<Line>']);
  });
});
