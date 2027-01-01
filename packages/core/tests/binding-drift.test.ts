/**
 * A statement that no longer matches the method it is about.
 *
 * `frond.config.ts` wins over the scan by design — it is the only answer for an op
 * inherited from an installed base class the workspace scan cannot see. The cost of that
 * order is that it wins SILENTLY: rename `publish(id)` to `publish(postId)` and the stated
 * binding keeps applying, the parameter receives nothing, and no test fails because
 * nothing is wrong with either half on its own.
 */
import { describe, it, expect } from 'vitest';
import { Fronds } from '../src/descriptor/Fronds.js';
import { HandlerContracts } from '../src/operation/HandlerContracts.js';
import type { FrondDescriptor } from '../src/descriptor/FrondDescriptor.js';
import type { HandlerEntry } from '../src/descriptor/HandlerEntry.js';

class PostHandler {
  publish() {
    /* stands in for the real one */
  }
}

const handlerWith = (params: string[]): HandlerEntry =>
  ({
    name: 'PostHandler',
    address: 'post',
    entityName: 'post',
    ctor: PostHandler,
    filePath: '/blog/PostHandler.ts',
    deps: [],
    exposed: true,
    operations: new Map([
      [
        'publish',
        {
          signature: {
            name: 'publish',
            params: params.map((name) => ({
              name,
              type: { raw: 'string', name: 'string' },
              optional: false,
            })),
          },
        },
      ],
    ]),
  }) as unknown as HandlerEntry;

const frondStating = (bound: string[]): FrondDescriptor =>
  ({
    name: 'blog',
    source: { path: '', package: '@fronds/blog' },
    providers: [],
    entities: [],
    handlers: [],
    presenters: [],
    collectors: [],
    seeds: [],
    operationsOverrides: {
      'post.publish': {
        binding: bound.map((name) => ({
          name,
          source: { kind: 'param' as const, name },
          optional: false,
        })),
      },
    },
  }) as unknown as FrondDescriptor;

const contractsOf = (frond: FrondDescriptor, handler: HandlerEntry) =>
  new HandlerContracts(Fronds.list([frond])[0]!, handler);
const bindingDrift = (frond: FrondDescriptor, handler: HandlerEntry) =>
  contractsOf(frond, handler).driftedBindings();
const operationsWithoutMethod = (
  frond: FrondDescriptor,
  handler: HandlerEntry,
  names: string[],
) => contractsOf(frond, handler).withoutMethod(names);

describe('a stated binding, against the signature it is about', () => {
  it('says nothing while the two agree', () => {
    expect(bindingDrift(frondStating(['id']), handlerWith(['id']))).toEqual([]);
  });

  it('names the parameter the method no longer declares', () => {
    const [found, ...rest] = bindingDrift(frondStating(['id']), handlerWith(['postId']));

    expect(rest, 'one finding per operation, not per parameter').toHaveLength(0);
    expect(found).toMatchObject({
      severity: 'warning',
      code: 'stated-binding-drifted',
      subject: 'PostHandler.publish',
    });
    // The message carries both halves: what was stated, and what is declared now.
    expect(found!.message).toContain('binds id on');
    expect(found!.message).toContain('(it has postId)');
  });

  it("warns rather than refuses — the statement is still the author's word", () => {
    const [found] = bindingDrift(frondStating(['id']), handlerWith(['postId']));

    // A boot that ran yesterday must not stop running because a parameter moved. What it
    // must not do is stay quiet.
    expect(found!.severity).toBe('warning');
  });

  it('leaves alone a statement about a signature nothing read', () => {
    // An op inherited from an INSTALLED base class: the workspace scan sees no signature,
    // and stating its contract is exactly what config exists for. Not drift.
    const unread = {
      ...handlerWith(['id']),
      operations: new Map(),
    } as unknown as HandlerEntry;

    expect(bindingDrift(frondStating(['id']), unread)).toEqual([]);
  });

  it('leaves alone a statement that binds nothing', () => {
    const noBinding = {
      ...frondStating([]),
      operationsOverrides: { 'post.publish': { description: 'just a sentence' } },
    } as unknown as FrondDescriptor;

    expect(bindingDrift(noBinding, handlerWith(['id']))).toEqual([]);
  });
});

describe('an operation, against the class that should answer it', () => {
  it('refuses one whose method is not there', () => {
    const [found, ...rest] = operationsWithoutMethod(frondStating([]), handlerWith([]), [
      'publish',
      'list',
    ]);

    expect(rest).toHaveLength(0);
    expect(found).toMatchObject({
      code: 'operation-without-method',
      subject: 'PostHandler.list',
    });
  });

  it('refuses rather than warns — unlike a drifted parameter, this op never answered', () => {
    const [found] = operationsWithoutMethod(frondStating([]), handlerWith([]), ['list']);

    expect(found!.severity).toBe('blocking');
  });

  it('finds a method the class inherits', () => {
    class Base {
      list() {
        /* an installed base class */
      }
    }
    class Child extends Base {}
    const inherited = { ...handlerWith([]), ctor: Child } as unknown as HandlerEntry;

    expect(operationsWithoutMethod(frondStating([]), inherited, ['list'])).toEqual([]);
  });
});
