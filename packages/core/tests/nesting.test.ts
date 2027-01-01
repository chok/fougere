/**
 * What nesting says, and what it does not.
 *
 * `shop` holds what its family shares and answers nothing; `cart` resolves its service and
 * `blog`, outside the family, must not. Nothing here says a frond may CALL another one — that
 * stays the façade's, at every placement.
 */
import nested from './fixtures-nesting/fronds.js';
import { describe, it, expect } from 'vitest';
import {
  createApp,
  createLocalRunner,
  TopologyDeclaration,
  Splittability,
} from '../src/index.js';
import { FrondTree } from '../src/boot/FrondTree.js';
import type { FrondEntries } from '../src/config/FrondEntries.js';
import { Fronds } from '../src/descriptor/Fronds.js';
import { Invocation } from '../src/wire/Invocation.js';
import type { FrondDescriptor } from '../src/descriptor/FrondDescriptor.js';

const family = { cart: { extends: 'shop' } };

const hosted = async (only?: string[]): Promise<Fronds> =>
  Fronds.list(only ? nested.filter((frond) => only.includes(frond.name)) : nested);

const nestingOf = (
  entries: FrondEntries | undefined,
  fronds: Fronds,
  remotes: Record<string, string> | undefined,
) => {
  const { parents: under, refusals: refused } = new FrondTree(entries, fronds, {
    remotes,
  });

  return { under, refused };
};

const codesOf = (refused: { code: string }[]): string[] => refused.map((one) => one.code);

describe('a child resolves what its parent declared', () => {
  it('answers when the tree puts it under the frond that holds the service', async () => {
    await using app = await createApp({
      fronds: await hosted(['shop', 'cart']),
      under: family,
    });

    const out = await createLocalRunner(app)(
      { address: 'cart', op: 'quote' },
      Invocation.empty,
    );

    expect(out).toBe('12.50 EUR');
  });

  it('refuses the same dependency from outside the family, at boot', async () => {
    await expect(
      createApp({
        fronds: await hosted(['shop', 'cart', 'blog']),
        under: family,
      }),
    ).rejects.toThrow(/PostHandler asks for Money/);
  });
});

describe('Splittability', () => {
  it('exempts an ancestor and keeps refusing a stranger', async () => {
    const fronds = [...(await hosted())].map(
      (frond): FrondDescriptor =>
        frond.name === 'cart' ? { ...frond, extends: 'shop' } : frond,
    );

    const violations = Splittability.fromApp({ fronds }).violations();

    expect(violations.map((one) => one.frond)).toEqual(['blog']);
    expect(violations[0]?.dependsOn).toEqual({
      key: 'Money',
      frond: 'shop',
      kind: 'provider',
    });
  });
});

describe('nestingOf', () => {
  it('reads who inherits from whom, and nothing else', async () => {
    const { under, refused } = nestingOf(family, await hosted(), undefined);

    expect([...under]).toEqual([['cart', 'shop']]);
    expect(refused).toEqual([]);
  });

  it("hands a parent's handlers to its child, which serves them", async () => {
    const fronds = (await hosted(['blog', 'shop'])).extending(
      new Map([['shop', 'blog']]),
    );

    expect(fronds.find((one) => one.name === 'blog')?.handlers).toEqual([]);
    expect(
      fronds.find((one) => one.name === 'shop')?.handlers.map((one) => one.address),
    ).toEqual(['post']);
  });

  it('refuses a parent placed at an address', async () => {
    const { refused } = nestingOf(family, await hosted(), {
      shop: 'http://localhost:4100',
    });

    expect(codesOf(refused)).toEqual(['frond-parent-remote']);
  });

  it('refuses a parent that declares rows', async () => {
    const { refused } = nestingOf(
      { shop: { extends: 'catalog' } },
      await hosted(),
      undefined,
    );

    expect(codesOf(refused)).toEqual(['frond-parent-entities']);
    expect(refused[0]?.message).toContain('product');
  });

  it('names a frond the process does not hold', async () => {
    const { refused } = nestingOf(
      { basket: { extends: 'shop' } },
      await hosted(),
      undefined,
    );

    expect(codesOf(refused)).toEqual(['frond-unknown']);
    expect(refused[0]?.subject).toBe('shop.basket');
  });

  it('says nothing about a module key, which the host resolves', async () => {
    const { refused } = nestingOf(
      { '@fougere/log': { options: './lines.jsonl' } },
      await hosted(),
      undefined,
    );

    expect(refused).toEqual([]);
  });

  it('refuses a chain — inheriting goes one level', async () => {
    const { refused } = nestingOf(
      { cart: { extends: 'shop' }, shop: { extends: 'blog' } },
      await hosted(),
      undefined,
    );

    // `shop` also serves, so it is refused twice — both are true, and a boot names them together.
    expect(codesOf(refused)).toContain('frond-extends-chain');
    expect(refused[0]?.message).toContain(
      "The frond 'cart' extends 'shop', which extends 'blog'",
    );
  });

  it('answers nothing when the config states no tree', async () => {
    const { under, refused } = nestingOf(undefined, await hosted(), undefined);

    expect([...under]).toEqual([]);
    expect(refused).toEqual([]);
  });
});

describe('parentsFirst', () => {
  it('puts a parent before the child that inherits from it', async () => {
    const fronds = await hosted();
    const ordered = fronds.parentsFirst(new Map([['blog', 'cart']]));

    // Every frond that inherits goes last, the rest keep the order the scan gave them.
    expect(ordered.map((frond) => frond.name).at(-1)).toBe('blog');
  });

  it('leaves a flat app exactly as it was', async () => {
    const fronds = await hosted();

    expect(fronds.parentsFirst(new Map())).toBe(fronds);
  });
});

describe('the declared topology', () => {
  it('leaves out a frond its family inherits from — it answers at no address', async () => {
    const fronds = [...(await hosted())];
    const declared = TopologyDeclaration.read({ fronds, remotes: {} });

    // `shop` holds what `cart` resolves and serves nothing, so it stands in every process
    // that carries one of its children — there is no one placement to report for it.
    expect(declared.fronds.map((one) => one.frond)).toEqual(['blog', 'cart']);
  });
});

describe('what a frond tree cannot hold', () => {
  const named = (name: string, path: string): FrondDescriptor => ({
    ...nested[0]!,
    name,
    source: { ...nested[0]!.source, path },
  });

  it('refuses two fronds of one name, naming where each came from', () => {
    const { refused } = nestingOf(
      undefined,
      Fronds.list([named('mail', 'fronds.ts'), named('mail', '@acme/mail')]),
      undefined,
    );

    expect(codesOf(refused)).toContain('frond-named-twice');
    expect(refused.find((one) => one.code === 'frond-named-twice')?.message).toContain(
      'fronds.ts and @acme/mail',
    );
  });

  it('refuses an extends that names no frond, rather than calling it left out', () => {
    const { refused } = nestingOf(
      { cart: { extends: 'shpo' } },
      Fronds.list([named('cart', 'fronds/cart')]),
      undefined,
    );

    expect(codesOf(refused)).toEqual(['frond-extends-unknown']);
  });
});
