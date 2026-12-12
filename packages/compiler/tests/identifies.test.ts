/**
 * `id: Primary<Post>` designates a row of `Post`; `title: Post['title']` names the field the value
 * obeys, read off the syntax since the checker answers `string`.
 */
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { computeBindingPlan } from '@fougere/core/descriptor';
import { scanProject } from '../src/scan/scanner.js';

const project = join(import.meta.dirname, 'fixtures-identifies');

async function bindingOf(op: string) {
  const { fronds } = await scanProject(project);
  const handler = fronds[0].handlers.find((one) => one.address === 'post')!;

  return computeBindingPlan(handler.operations.get(op)!.signature!.params, new Set());
}

describe('a parameter typed by a field of an entity', () => {
  it('designates a row of that entity through Primary', async () => {
    expect((await bindingOf('publish'))[0]?.source)
      .toEqual({ kind: 'param', name: 'id', field: { entity: 'Post', name: 'id' }, identifies: 'Post' });
  });

  it('designates the same row when the primary field is named', async () => {
    expect((await bindingOf('retitle'))[0]?.source).toEqual((await bindingOf('publish'))[0]?.source);
  });

  it('borrows the rules of any other field, and designates nothing', async () => {
    const { diagnostics } = await scanProject(project);

    expect((await bindingOf('retitle'))[1]?.source).toEqual({ kind: 'param', name: 'title', field: { entity: 'Post', name: 'title' } });
    expect(diagnostics).toEqual([]);
  });
});

describe('a plain parameter of an entity\'s own handler', () => {
  it('designates nothing, even under the primary\'s name', async () => {
    expect((await bindingOf('archive'))[0]?.source).toEqual({ kind: 'param', name: 'id' });
  });

  it('stays a plain value under the name of any other field', async () => {
    expect((await bindingOf('search'))[0]?.source).toEqual({ kind: 'param', name: 'title' });
  });

  it('never reads a list as one key', async () => {
    expect((await bindingOf('merge'))[0]?.source).not.toHaveProperty('identifies');
  });

  it('designates nothing in a handler no entity is named after', async () => {
    const { fronds } = await scanProject(project);
    const handler = fronds[0].handlers.find((one) => one.address === 'feed')!;
    const [binding] = computeBindingPlan(handler.operations.get('read')!.signature!.params, new Set());

    expect(binding?.source).toEqual({ kind: 'param', name: 'id' });
  });
});
