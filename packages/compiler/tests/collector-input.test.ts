/**
 * Two schema-typed parameters do not make two input candidates when one is collected.
 * Provenance leaves Post as the only input candidate, so parameter order changes neither
 * the inferred validator nor the binding plan.
 */
import { scanProject, scannedAppOptions } from '../src/index.js';
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { createContainer } from '@fougere/container';
import { json } from '@fougere/schema';
import { createApp, createLocalRunner, Invocation } from '@fougere/core';

const root = join(import.meta.dirname, 'fixtures-collector-input');

/** A valid Post input, and the same one for both calls. */
const input = { id: 'p1', title: 'Ferns unfurl in silence' };
const session = { name: 'session', state: { user: json() } };
const state = { user: { id: 'u-1', email: 'alice@example.com', role: 'author' } };

describe('an inferred input beside a collected entity', () => {
  it('uses provenance to keep only the input entity as an input candidate', async () => {
    const scan = await scanProject(root);
    const operations = scan.fronds[0].handlers[0].operations;

    expect(scan.diagnostics.filter((d) => d.code === 'input-contract-ambiguous')).toEqual([]);
    expect(operations.get('bodyFirst')?.input?.getFields()).toHaveProperty('title');
    expect(operations.get('collectorFirst')?.input?.getFields()).toHaveProperty('title');
    await using app = await createApp({ ...(await scannedAppOptions(root)), createContainer, extensions: [session] });

    const out = await createLocalRunner(app)(
      { address: 'post', op: 'bodyFirst' },
      { ...Invocation.empty, input, state },
    );

    expect(out).toEqual({ title: 'Ferns unfurl in silence', role: 'author' });
  });

  it('validates the same input the same way when the collected parameter is first', async () => {
    await using app = await createApp({ ...(await scannedAppOptions(root)), createContainer, extensions: [session] });

    const out = await createLocalRunner(app)(
      { address: 'post', op: 'collectorFirst' },
      { ...Invocation.empty, input, state },
    );

    expect(out).toEqual({ title: 'Ferns unfurl in silence', role: 'author' });
  });

  it('creates the collected entity from what the request sends, never from who calls', async () => {
    await using app = await createApp({ ...(await scannedAppOptions(root)), createContainer, extensions: [session] });
    const sent = { email: 'bob@example.com', role: 'reader' };

    const out = await createLocalRunner(app)(
      { address: 'user', op: 'register' },
      { ...Invocation.empty, input: sent, state },
    );

    expect(out).toMatchObject(sent);
  });
});
