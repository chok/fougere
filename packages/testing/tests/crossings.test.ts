import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RPC_ADDRESS, Invocation } from '@fougere/core';
import { Crossings } from '../src/fault/Crossings.js';

describe('the calls to another process a run never broke', () => {
  it('are the ones it crossed less the ones a test put a fault in front of', async () => {
    const root = mkdtempSync(join(tmpdir(), 'fougere-crossings-'));
    try {
      const crossings = new Crossings(root);
      const line = crossings.noting(async () => undefined);
      await line({ address: 'price', op: 'total' }, Invocation.empty);
      await line({ address: 'product', op: 'list' }, Invocation.empty);
      await line({ address: RPC_ADDRESS, op: 'discover' }, Invocation.empty);
      crossings.broken(['price.total']);

      expect(new Crossings(root).neverBroken()).toEqual(['product.list']);

      crossings.clear();
      expect(crossings.neverBroken()).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
