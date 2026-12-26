/**
 * What an operation can refuse, walked from every `throw` up to whoever reaches it.
 *
 * Reading a handler's own body answers "at least these", which is not a contract — a guard moved
 * into a helper would silently shrink what an app promises. These fixtures put the guards beside
 * the handler on purpose, and the walk has to cross two of them.
 */
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { EffectiveOperationModel } from '@fougere/core';
import { Refusals } from '../src/operation/Refusals.js';
import { ScanContext } from '../src/source/ScanContext.js';
import { scanProject } from '../src/index.js';

const handler = join(import.meta.dirname, 'fixtures-refusals/fronds/shop/handlers/OrderHandler.ts');
const walked = async () => {
  const scanned = new ScanContext(join(import.meta.dirname, 'fixtures-refusals')).classIn(handler);
  const refusals = Refusals.in(scanned.program);

  return new Map(scanned.ownMethods().map((method) => [method.name.getText(), refusals.of(method)]));
};

describe('the walk', () => {
  it('crosses the helpers a body only calls', async () => {
    const found = await walked();

    // `ship` throws CONFLICT itself; the other two live two calls away.
    expect(found.get('ship')).toEqual(['CONFLICT', 'GONE', 'PRECONDITION_FAILED']);
  }, 30_000);

  /**
   * A guard reached through an IMPORT, which is what `fougere check` asks a frond to do.
   *
   * The callee resolved to its import specifier, callable in no sense the walk admitted, so the
   * edge was dropped: moving three guards out of `site/fronds/blog` cut what `publish` promises
   * from five codes to two, with no change of behaviour — exactly what walking upward exists to
   * prevent.
   */
  it('crosses a helper that lives in another module', async () => {
    const found = await walked();

    expect(found.get('reserve')).toEqual(['UNPROCESSABLE_ENTITY']);
  }, 30_000);

  /**
   * Through a PORT: the call lands on the abstract method, and what refuses is what stands behind
   * it — a realization, and a wrapper's guard before it hands over to `inner`. Without the edge from
   * the base to its overrides the walk stopped at the abstract method and `pay` promised nothing.
   */
  it('crosses a port to every realization and wrapper standing behind it', async () => {
    const { fronds } = await scanProject(join(import.meta.dirname, 'fixtures-refusals'));
    const { operations } = EffectiveOperationModel.of(fronds, { diagnostics: [] });

    expect(operations.find((op) => op.name === 'pay')!.errors).toEqual(['FORBIDDEN', 'UNPROCESSABLE_ENTITY']);
  }, 30_000);

  /** A refusal of the frond it calls reaches its own caller, so it is promised there too. */
  it('crosses the facade of another frond', async () => {
    const { fronds } = await scanProject(join(import.meta.dirname, 'fixtures-refusals'));
    const { operations } = EffectiveOperationModel.of(fronds, { diagnostics: [] });

    expect(operations.find((op) => op.name === 'add')!.errors).toEqual(['NOT_FOUND']);
  }, 30_000);

  it('says nothing of an operation that reaches no refusal', async () => {
    expect((await walked()).get('quote')).toEqual([]);
  }, 30_000);

  /** `toPublicError` replaces its message, so a caller learns nothing it can act on. */
  it('leaves out the one whose message never travels', async () => {
    expect((await walked()).get('audit')).toEqual([]);
  }, 30_000);

  /** The errors are the method's, and two classes may share a name: `PostHandler` in two fronds, or on two surfaces. */
  it('gives each of two classes of one name its own', async () => {
    const { fronds } = await scanProject(join(import.meta.dirname, 'fixtures-refusals-same-name'));
    const errorsIn = (name: string) => fronds.find((frond) => frond.name === name)!.handlers
      .map(({ surface, operations }) => [surface, operations.get('publish')!.errors]);

    expect(errorsIn('blog')).toEqual([[undefined, ['CONFLICT']], ['public', ['GONE']]]);
    expect(errorsIn('shop')).toEqual([[undefined, ['NOT_FOUND']]]);
  }, 30_000);
});
