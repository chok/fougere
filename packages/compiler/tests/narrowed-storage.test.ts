/** The type asked for is the type written: a type narrowing `Storage` is a key of its own. */
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { createContainer } from '@fougere/container';
import { createApp, type StorageFactory } from '@fougere/core';
import { scanProject, scannedAppOptions } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-narrowed-storage');

describe('a type narrowing Storage', () => {
  it('is asked for under its own name', async () => {
    const scan = await scanProject(root);
    const repository = scan.fronds[0]!.providers.find((one) => one.ctor.name === 'CardRepository');

    expect(repository?.deps).toEqual(['RankedStorage<Card>']);
  });

  it('refuses the boot naming it, since nothing answers it', async () => {
    const options = await scannedAppOptions(root);

    await expect(createApp({ ...options, createContainer, storageFactory: (() => ({})) as unknown as StorageFactory }))
      .rejects.toThrow(/RankedStorage<Card>/);
  });

  it('leaves a class whose name ends in Storage alone', async () => {
    const scan = await scanProject(root);
    const handler = scan.fronds[0]!.handlers.find((one) => one.ctor.name === 'CardHandler');

    expect(handler?.deps).toEqual(['CardRepository', 'FileStorage']);
  });
});
