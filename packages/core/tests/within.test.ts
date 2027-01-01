/** A context an extension opens around every call: what reads it finds it, whichever extension came first. */
import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import {
  ambient,
  createApp,
  createLocalRunner,
  frond,
  Invocation,
  type App,
  type Extension,
} from '../src/index.js';
import { Project } from '../src/node.js';

class NoteHandler {
  async read(): Promise<number> {
    return 1;
  }
}
const notes = () =>
  frond('notes', {
    handlers: [{ ctor: NoteHandler, deps: [], operations: { read: { params: {} } } }],
  });
const read = (app: App) =>
  createLocalRunner(app)({ address: 'note', op: 'read' }, Invocation.empty);

describe('app.within', () => {
  const slot = ambient.slot<string>('test-context');
  const opener: Extension = {
    name: 'opener',
    up: (app) => {
      app.within((_call, next) => slot.within('open', next));
    },
  };
  const readers = (seen: (string | undefined)[]): Extension => ({
    name: 'reader',
    up: (app) => {
      app.use((_call, next) => {
        seen.push(slot.current());

        return next();
      });
    },
  });

  it.each([
    ['before', true],
    ['after', false],
  ])('is around a middleware an extension added %s it', async (_when, isFirst) => {
    const seen: (string | undefined)[] = [];
    await using app = await createApp({
      fronds: [notes()],
      extensions: isFirst ? [readers(seen), opener] : [opener, readers(seen)],
    });
    await read(app);

    expect(seen).toEqual(['open']);
  });
});

describe('the name of an app', () => {
  it('is the one its host gives, `app` without one', async () => {
    await using named = await createApp({ name: 'catalog', fronds: [notes()] });
    await using plain = await createApp({ fronds: [notes()] });

    expect([named.name, plain.name]).toEqual(['catalog', 'app']);
  });

  it('is read by a host off the project: its manifest, or its directory', () => {
    const root = mkdtempSync(join(tmpdir(), 'fern-'));
    try {
      expect(new Project(root).name).toBe(basename(root));
      writeFileSync(join(root, 'package.json'), '{ "name": "@acme/shop" }');
      expect(new Project(root).name).toBe('@acme/shop');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
