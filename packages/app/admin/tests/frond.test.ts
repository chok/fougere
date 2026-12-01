import { describe, it, expect } from 'vitest';
import { createApp, createLocalRunner, ErrorCode, FougereError, frond, Invocation, type InvocationContext } from '@fougere/core';
import { text } from '@fougere/schema';
import adminFrond, { AdminAccess } from '../src/frond.js';

class StaffOnly extends AdminAccess {
  async check(call: InvocationContext): Promise<void> {
    if (call.state.role !== 'admin') {
      throw new FougereError({ code: ErrorCode.FORBIDDEN, message: 'Administrators only.' });
    }
  }
}

const KEY = '@fougere/admin/frond';
const booted = () => createApp({
  fronds: [adminFrond(), frond('admin', { providers: [StaffOnly] })],
  under: { [KEY]: {}, admin: { extends: KEY } },
  extensions: [{ name: 'auth', state: { role: text() } }],
});
const asking = (role: string) => ({ ...Invocation.empty, state: { role } });
const topology = { address: 'admin', op: 'readTopology' };

describe('the admin frond', () => {
  it('refuses to boot until the project says who may read it', async () => {
    await expect(createApp({ fronds: [adminFrond()], under: { [KEY]: {} } })).rejects.toThrow(/AdminAccess/);
  });

  it('refuses a caller its access does not let in', async () => {
    await using app = await booted();

    await expect(createLocalRunner(app)(topology, asking('reader'))).rejects.toMatchObject({ code: ErrorCode.FORBIDDEN });
  });

  it('draws the declared topology, and says the calls are not counted where nothing observes them', async () => {
    await using app = await booted();

    const read = await createLocalRunner(app)(topology, asking('admin')) as { counted: boolean; declared: unknown };

    expect(read.counted).toBe(false);
    expect(read.declared).toBeDefined();
  });

  it('reads what an observing process counted', async () => {
    await using app = await booted();
    app.container.registerValue('TopologyReport', () => ({ since: 1, active: 0, fronds: [], edges: [], declared: { fronds: [], edges: [] } }));

    const read = await createLocalRunner(app)(topology, asking('admin')) as { counted: boolean; since: number };

    expect(read).toMatchObject({ counted: true, since: 1 });
  });
});
