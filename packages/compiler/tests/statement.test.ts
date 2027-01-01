/**
 * The scan written as the statement an author would write, and booted from: what a frond is made
 * of has to come back whole, since a host reading the statement never reads the sources.
 */
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createJiti } from 'jiti';
import { EffectiveOperationModel, type FrondDescriptor } from '@fougere/core';
import { scanProject, emitAppOptions } from '../src/index.js';
import { JITI_OPTIONS, Project } from '@fougere/core/node';

async function stated(
  fixture: string,
): Promise<{ scanned: FrondDescriptor; written: FrondDescriptor; statement: string }> {
  const root = join(import.meta.dirname, fixture);
  const scan = await scanProject(root);
  const statement = emitAppOptions(scan);
  mkdirSync(join(root, '.fougere'), { recursive: true });
  const file = join(root, '.fougere', 'fronds.generated.ts');
  writeFileSync(file, statement);
  const jiti = createJiti(pathToFileURL(root + '/').href, {
    ...JITI_OPTIONS,
    alias: await new Project(root).aliases(),
  });
  const [written] = (await jiti.import(file, { default: true })) as FrondDescriptor[];

  return { scanned: scan.fronds[0]!, written: written!, statement };
}

describe('a statement written from the scan', () => {
  /** A refusal names the file, and a build runs on one machine and answers on another. */
  it('names its files from the root of the project, never from the disk that scanned it', async () => {
    const root = join(import.meta.dirname, 'fixtures-config-contract');
    const statement = emitAppOptions(await scanProject(root));

    expect(statement).toMatch(/files: \[\[_\d+, "fronds\//);
    expect(statement).not.toContain(root);
  });

  it('imports `frond` alone, whatever an operation refuses, since a project may refuse an unused import', async () => {
    const written = async (fixture: string) =>
      emitAppOptions(await scanProject(join(import.meta.dirname, fixture)));

    expect(await written('fixtures-config-contract')).toContain(
      "import { frond } from '@fougere/core';",
    );
    expect(await written('fixtures-refusals')).toContain(
      "import { frond } from '@fougere/core';",
    );
  });

  it('brings back what the frond is made of beyond its classes', async () => {
    const { scanned, written } = await stated('fixtures-statement');

    expect(written.ports).toEqual({ Dispatcher: ['Timing', 'Audit'] });
    expect(
      written.providers
        .filter((one) => one.implements)
        .map((one) => one.name)
        .sort(),
    ).toEqual(['Audit', 'Timing']);
    expect(written.presenters[0]!.fieldMeta).toEqual(scanned.presenters[0]!.fieldMeta);
    expect(written.extensions?.map((one) => one.name)).toEqual(['stamp']);
    expect(written.seeds[0]!.data).toEqual([
      { id: 'b1', title: 'Pnin', shelvedAt: new Date('1957-03-07T00:00:00Z') },
    ]);
    expect(written.handlers.map((one) => one.exposed)).toEqual(
      scanned.handlers.map((one) => one.exposed),
    );
  }, 30_000);

  it('keeps the contracts frond.config.ts states, a view included', async () => {
    const { scanned, written } = await stated('fixtures-config-contract');
    const opsOf = (frond: FrondDescriptor) =>
      EffectiveOperationModel.fromDescriptors([frond]).forHandler(
        frond.handlers.find((one) => one.address === 'note')!,
      );

    expect(Object.keys(opsOf(written).get('retitle')!.input!.getFields())).toEqual(
      Object.keys(opsOf(scanned).get('retitle')!.input!.getFields()),
    );
    expect(opsOf(written).get('archive')?.kind).toBe('command');
  }, 30_000);

  it('names the view a handler is built on, and never cuts it again from its entity', async () => {
    const { statement } = await stated('fixtures-generic-base');

    expect(statement).toMatch(/extends: \[\w+_Archive, \w+_BookCard\]/);
    expect(statement).not.toContain('.pick(');
  });

  it('exports the terms of vocabulary/ for the whole process, beside the fronds', async () => {
    const scan = await scanProject(join(import.meta.dirname, 'fixtures-conventions'));
    const statement = emitAppOptions(scan);

    expect(scan.vocabulary?.map((entry) => entry.name)).toEqual(['ulid']);
    expect(statement).toContain(
      "import { ulid as _0_ulid } from '@fronds/shop/vocabulary/ulid.js';",
    );
    expect(statement).toContain('export const vocabulary = [_0_ulid];');
  }, 30_000);
});
