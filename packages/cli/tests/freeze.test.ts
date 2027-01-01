/**
 * `fougere freeze` — the one place the repo asks a human a question, and what makes it
 * unnecessary. The handler is called directly: it writes, so the fixture is copied first.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  access,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { entity, primary, text } from '@fougere/schema';
import { EntityShapes } from '../src/frozen/EntityShapes.js';
import { FrozenVersions } from '../src/frozen/FrozenVersions.js';
import { fougere } from './terminal.js';
import FreezeHandler from '../fronds/analysis/handlers/FreezeHandler.js';
import ProjectScan from '../fronds/analysis/services/ProjectScan.js';

const fixture = join(import.meta.dirname, 'fixtures-freeze');
let root: string;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'fougere-freeze-'));
  await cp(fixture, root, { recursive: true });
});

const freeze = () => new FreezeHandler(new ProjectScan());

describe('freeze', () => {
  it('a field that says what it was leaves nothing to ask', async () => {
    // v1 held `email`, the entity now declares `mail` with `previous: { mail: 'email' }`.
    // Without it the pair is ambiguous and nothing reaches the disk.
    const seen = await freeze().execute({ version: 'v2', root });

    expect(seen.ambiguous).toEqual({});
    expect(seen.written).toBe(true);
    expect(seen.previous).toBe('v1');
  });

  it('records under the directory `conventions:` names', async () => {
    await rename(join(root, 'fronds/blog/versions'), join(root, 'fronds/blog/history'));
    await writeFile(
      join(root, 'fougere.config.ts'),
      "export default { conventions: { dirs: { versions: 'history' } } };\n",
    );

    const seen = await freeze().execute({ version: 'v2', root });

    expect(seen.previous).toBe('v1');
    await expect(
      access(join(root, 'fronds/blog/history/v2/shape.json')),
    ).resolves.toBeUndefined();
    await expect(access(join(root, 'fronds/blog/versions'))).rejects.toThrow();
  });

  it('a version steps from the chain tip, not from the last name in the directory', async () => {
    // A hotfix cut after v2: its own step says it follows v1, and sorting names would
    // have made the NEXT version step from it rather than from v2.
    await freeze().execute({ version: 'v2', root });
    const hotfix = join(root, 'fronds/blog/versions/v1.9');
    await mkdir(hotfix, { recursive: true });
    await cp(
      join(root, 'fronds/blog/versions/v2/shape.json'),
      join(hotfix, 'shape.json'),
    );
    await writeFile(
      join(hotfix, 'from.json'),
      JSON.stringify({
        previous: 'v2',
        entities: {},
        entitiesAdded: [],
        entitiesRemoved: [],
      }),
    );

    expect((await freeze().execute({ version: 'v3', root })).previous).toBe('v1.9');
  });

  it('refuses a versions directory that is not one line', async () => {
    await mkdir(join(root, 'fronds/blog/versions/v9'), { recursive: true });

    // Two versions with no step: two starts, so nothing says which line to replay.
    await expect(freeze().execute({ version: 'v2', root })).rejects.toThrow(
      /must follow one another in a single line/,
    );
  });

  it('the answer is recorded, so a later run needs no one present', async () => {
    await freeze().execute({ version: 'v2', root });

    const step = JSON.parse(
      await readFile(join(root, 'fronds/blog/versions/v2/from.json'), 'utf8'),
    );

    expect(step.renamed).toEqual({ post: { email: 'mail' } });
    expect(step.entities.post.changes).toContainEqual(
      expect.objectContaining({ kind: 'renamed', from: 'email', to: 'mail' }),
    );
  });

  describe('when the entity says nothing of a field that left', () => {
    beforeEach(async () => {
      const path = join(root, 'fronds/blog/entities/Post.ts');
      await writeFile(
        path,
        (await readFile(path, 'utf8')).replace("{ previous: { mail: 'email' } },", ''),
      );
    });

    it('records nothing, and records it gone once told so', async () => {
      const seen = await freeze().execute({ version: 'v2', root });
      expect(seen).toMatchObject({
        written: false,
        ambiguous: { post: [{ removed: 'email', added: 'mail' }] },
      });

      const told = await freeze().execute({ version: 'v2', root, dropped: 'post.email' });
      expect(told.written).toBe(true);
      expect(told.step?.entities.post?.changes.map((change) => change.kind)).toEqual(
        expect.arrayContaining(['removed', 'added']),
      );
    });

    it('with nobody to answer, exits 1 naming both ways out', async () => {
      const { code, stderr } = await fougere(root, ['freeze', 'v2']);

      expect(code).toBe(1);
      expect(stderr).toContain("previous: { mail: 'email' }");
      expect(stderr).toContain('--dropped post.email');
    });
  });

  it('asks about an entity two fronds hold, whichever of them is unsure', async () => {
    const was = {
      blog: class Author extends entity({ id: primary(), name: text() }) {},
      shop: class Author extends entity({ id: primary(), city: text() }) {},
    };
    const now = { blog: 'label: text()', shop: 'city: text(), zip: text()' };
    for (const frond of ['blog', 'shop'] as const) {
      await rm(join(root, `fronds/${frond}`), { recursive: true, force: true });
      await new FrozenVersions(join(root, `fronds/${frond}/versions`)).write(
        'v1',
        new EntityShapes([{ name: 'Author', entityClass: was[frond] }]).bundle(),
      );
      await mkdir(join(root, `fronds/${frond}/entities`));
      await writeFile(
        join(root, `fronds/${frond}/entities/Author.ts`),
        `import { entity, primary, text } from '@fougere/schema';
export default class Author extends entity({ id: primary(), ${now[frond]} }) {}
`,
      );
    }

    const seen = await freeze().execute({ version: 'v2', root });

    expect(seen).toMatchObject({
      written: false,
      ambiguous: { author: [{ removed: 'name', added: 'label' }] },
    });
  });

  it('refuses a version another one follows', async () => {
    await freeze().execute({ version: 'v2', root });
    const before = await readFile(
      join(root, 'fronds/blog/versions/v2/from.json'),
      'utf8',
    );
    await freeze().execute({ version: 'v3', root });

    await expect(freeze().execute({ version: 'v2', root })).rejects.toThrow(
      'v2 is already recorded and v3 follows it',
    );
    expect(await readFile(join(root, 'fronds/blog/versions/v2/from.json'), 'utf8')).toBe(
      before,
    );
  });
});
