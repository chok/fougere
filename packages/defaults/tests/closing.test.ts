/** A source that fails, as it opens or as it closes, leaves none of the others open. */
import { beforeEach, describe, expect, it } from 'vitest';
import { createMemorySource } from '@fougere/adapter-memory';
import { Sources } from '@fougere/core';
import { Format } from '@fougere/schema';
import { resolveStorage } from '../src/index.js';

const events: string[] = [];
const register = (
  name: string,
  { open = () => {}, close = () => {} }: { open?: () => void; close?: () => void },
) =>
  Sources.register(name, {
    format: Format.object(`source/${name}`)
      .key('type', Format.tokens([name]))
      .closed(),
    open: () => {
      open();

      return {
        ...createMemorySource(),
        close: async () => {
          close();
          events.push(name);
        },
      };
    },
  });
const fails = (message: string) => () => {
  throw new Error(message);
};
register('sound', {});
register('unreachable', { open: fails('nobody answers') });
register('stuck', { close: fails('still in use') });

describe('several sources', () => {
  beforeEach(() => events.splice(0));

  it('are closed when one of them does not open', async () => {
    expect(() =>
      resolveStorage({
        main: { type: 'sound' },
        archive: { type: 'unreachable', rows: ['Post'] },
      } as never),
    ).toThrow(/sources\.archive[\s\S]*nobody answers/);
    await Promise.resolve();

    expect(events).toEqual(['sound']);
  });

  it('are closed when the config that lists them is refused', async () => {
    expect(() =>
      resolveStorage({ main: { type: 'sound' }, other: { type: 'sound' } } as never),
    ).toThrow(/source-default-ambiguous/);
    await Promise.resolve();

    expect(events).toEqual(['sound', 'sound']);
  });

  it('are all closed though one refuses, which is said', async () => {
    const { close } = resolveStorage({
      main: { type: 'sound' },
      archive: { type: 'stuck', rows: ['Post'] },
    } as never);

    await expect(close!()).rejects.toThrow('still in use');
    expect(events).toEqual(['sound']);
  });
});
