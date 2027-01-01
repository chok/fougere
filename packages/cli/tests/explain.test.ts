import { describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ExplainHandler from '../fronds/analysis/handlers/ExplainHandler.js';
import ProjectScan from '../fronds/analysis/services/ProjectScan.js';
import '@fougere/adapter-rest';
import ExplainCommand from '../app/commands/ExplainCommand.js';
import { Ui } from '../src/terminal/Ui.js';

const fixture = join(import.meta.dirname, 'fixtures-explain');
const explain = () => new ExplainHandler(new ProjectScan());

describe('explain', () => {
  it('reports the resolved contract of a valid operation', async () => {
    const result = await explain().execute({ operation: 'Post.publish', root: fixture });

    expect(result).toMatchObject({
      operation: 'Post.publish',
      handler: { class: 'PostHandler', address: 'post', method: 'publish' },
      kind: 'command',
      input: 'Post',
      output: { type: 'Post', cardinality: 'one' },
      exposure: { surfaces: ['default', 'public'], adapters: ['graphql', 'rest'] },
      frond: 'blog',
      placement: 'local',
      remote: null,
    });
    expect(ExplainCommand.describe(result)).toContain('PostHandler.publish');
  });

  it('names what an operation answers when that is no row', async () => {
    const result = await explain().execute({
      operation: 'Post.readingTime',
      root: fixture,
    });

    expect(result.output).toEqual({ type: 'string', cardinality: null });
  });

  it('emits stable, parsable JSON with the agent-facing keys', async () => {
    const result = await explain().execute({ operation: 'Post.publish', root: fixture });
    const parsed = JSON.parse(Ui.jsonOf(result));

    expect(parsed).toMatchObject({
      operation: 'Post.publish',
      kind: 'command',
      handler: { class: 'PostHandler', method: 'publish' },
      exposure: { surfaces: ['default', 'public'] },
      frond: 'blog',
      // Where the work GOES, beside where it answers. This handler reaches nothing outside its
      // own frond, and that is a fact worth stating: zero hops is a number, not an absence.
      reach: { fronds: [], hops: 0 },
    });
    expect(Object.keys(parsed)).toEqual([
      'operation',
      'handler',
      'kind',
      'description',
      'input',
      'output',
      'parameters',
      'collectors',
      'semantics',
      'exposure',
      'frond',
      'placement',
      'remote',
      'reach',
    ]);
    expect(parsed.semantics).toEqual({
      optional: 'undefined',
      undefined: 'absence',
      null: 'explicit-value',
      jsonObjectUndefined: 'omitted',
    });
  });

  it('lists each op with its kind and where each protocol that answers places it', async () => {
    const listing = await explain().list({ root: fixture });

    expect(listing.protocols).toEqual(['rest']);
    expect(listing.operations).toContainEqual({
      id: 'blog/default/Post.publish',
      frond: 'blog',
      address: 'post.publish',
      kind: 'command',
      answers: { rest: 'POST /api/blog/posts/publish' },
    });
    expect(ExplainCommand.describeListing(listing)).toMatch(
      /post\.publish\s+command\s+POST \/api\/blog\/posts\/publish/,
    );
  });

  it('refuses an unknown operation with deterministic available names', async () => {
    await expect(
      explain().execute({ operation: 'Post.missing', root: fixture }),
    ).rejects.toThrow("Unknown operation 'Post.missing'. `fougere explain` lists them.");
  });

  it('names the one a typing mistake was meant to be', async () => {
    await expect(
      explain().execute({ operation: 'post.publsh', root: fixture }),
    ).rejects.toThrow("Did you mean 'post.publish'?");
  });

  it('shows the input and collector bindings from the resolved plan', async () => {
    const result = await explain().execute({ operation: 'Post.publish', root: fixture });

    expect(result.parameters).toEqual([
      {
        name: 'input',
        type: 'Post',
        optional: false,
        nullable: false,
        undefinable: false,
        binding: { kind: 'input' },
      },
      {
        name: 'user',
        type: 'User',
        optional: true,
        nullable: false,
        undefinable: true,
        binding: { kind: 'collector', typeName: 'user' },
      },
    ]);
    expect(result.collectors).toEqual([
      expect.objectContaining({ typeName: 'user', class: 'CurrentUserCollector' }),
    ]);
  });

  it('reads an operation whose neighbour of a longer name does not resolve', async () => {
    const root = await mkdtemp(join(tmpdir(), 'fougere-explain-'));
    await mkdir(join(root, 'fronds/shop/handlers'), { recursive: true });
    await writeFile(
      join(root, 'fronds/shop/handlers/CartHandler.ts'),
      `export default class CartHandler {
  async cut(): Promise<string> { return 'one'; }
  async cutAll(basket: Nowhere): Promise<string> { return 'all'; }
}
`,
    );

    await expect(
      explain().execute({ operation: 'Cart.cut', root }),
    ).resolves.toMatchObject({ handler: { method: 'cut' } });
    await expect(explain().execute({ operation: 'Cart.cutAll', root })).rejects.toThrow(
      'parameter-binding-unknown',
    );
  });
});
