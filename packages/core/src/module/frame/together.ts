import { ambient } from '#ambient';
import { upperFirst, lowerFirst, type SchemaView } from '@fougere/schema';
import type { Container } from '@fougere/container';
import { membersOfTogetherKey, type Storage } from '../../storage/Storage.js';
import { type StorageFactory } from '../../storage/StorageFactory.js';
import type { Logger } from '../../builtin/Logger.js';
import { recording, unwind, type Undo } from './frame.js';
import type { Diagnostic } from '../../diagnostic.js';
import { frame, refuseInFrame } from '../../slots.js';
import { subjectsOf } from '../../wire/SubjectKey.js';

/** Everything the boot knows that a frame needs, gathered once for every frond. */
export interface FrameWorld {
  /** Every entity of every frond, by registration key. A frame crosses fronds by design. */
  entityByName: Map<string, SchemaView>;
  /** Which frond holds an entity — the question `remotes:` turns into a refusal. */
  frondOf: Map<string, string>;
  hostedHere: (frond: string) => boolean;
  storageFactory?: StorageFactory;
  sourceOf?: (entityName: string) => string | undefined;
  /** Whether that source hands one out — asked before the frame is built, not at the call. */
  transacts?: (source: string) => boolean;
  transacted?: <R>(source: string, fn: (storageFactory: StorageFactory) => Promise<R>) => Promise<R>;
  /** A member's rows as its own frond hands them out — its links, then the guards. */
  rowsOf: (entity: { name: string; schema: SchemaView }, realization: Storage) => Storage;
  log: Logger;
}

type Member = { name: string; schema: SchemaView };

function entitiesNamed(
  named: readonly string[],
  world: FrameWorld,
  asked: Asked,
  refused: Diagnostic[],
): Member[] {
  return named.flatMap((member) => {
    const name = lowerFirst(member);
    const schema = world.entityByName.get(name);
    if (schema) return [{ name, schema }];

    refused.push({
      ...asked,
      code: 'together-entity-unknown',
      message: `Together<[…${member}…]>: there is no entity named ${member}. `
        + 'It lists the entities its run() writes.',
    });

    return [];
  });
}

type Asked = { severity: 'blocking'; filePath: string; subject: string };

function remoteMembers(members: readonly Member[], world: FrameWorld, asked: Asked, refused: Diagnostic[]): void {
  for (const member of members) {
    const frond = world.frondOf.get(member.name);
    if (frond && !world.hostedHere(frond)) {
      refused.push({
        ...asked,
        code: 'together-member-remote',
        message: `${member.name} belongs to the frond '${frond}', which runs in another process, so Together cannot include it. `
          + 'Run that frond here, or split the work in two and link the halves with a fact.',
      });
    }
  }
}

function inFrame<R>(
  key: string,
  members: readonly Member[],
  factory: StorageFactory,
  wrap: (member: Member, realization: Storage) => Storage,
  fn: (entities: unknown[]) => Promise<R>,
): Promise<R> {
  const rows = new Map(members.map((member) => [member.name, wrap(member, factory(member.schema, member.name))]));

  return frame.within({ key, rowsOf: (entity) => rows.get(entity) }, () => fn([...rows.values()]));
}

const WRITES = ['create', 'createAll', 'update', 'updateByKeys', 'upsert', 'upsertAll', 'delete'] as const;

/**
 * An entity's rows, refusing to write while a `Together` runs: what it writes then lands outside what it can take back.
 *
 * Documented: [write several rows as one](https://fougere.dev/docs/data/together).
 */
export function outsideFrames<T extends object>(storage: T, entity: string): T {
  const refusing = Object.create(storage) as Record<string, unknown>;
  for (const gesture of WRITES) {
    const write = (storage as Record<string, unknown>)[gesture];
    if (typeof write !== 'function') continue;
    refusing[gesture] = function (this: unknown, ...args: unknown[]) {
      refuseInFrame(`${entity}.${gesture}() does not go through what run() hands`, `Write with what run() hands, listing ${upperFirst(entity)} if it is not there, or do it after run() returns.`);

      return (write as (...given: unknown[]) => unknown).apply(this, args);
    };
  }

  return refusing as T;
}

/** Register one frame per key a handler or provider of this frond asked for. */
export function registerFrames(
  scope: Container,
  wanted: Iterable<{ key: string; filePath: string }>,
  world: FrameWorld,
  refused: Diagnostic[],
): void {
  let registered = 0;
  const seen = new Set<string>();

  for (const { key, filePath } of wanted) {
    if (seen.has(key)) continue;
    seen.add(key);

    const names = membersOfTogetherKey(key);
    if (!names) continue;

    registered += 1;
    const asked = { severity: 'blocking', filePath, subject: key } as const;
    if (!world.storageFactory) {
      refused.push({
        ...asked,
        code: 'together-needs-storage',
        message: `Together<[${names.join(', ')}]> needs a storage, and this app has none.`,
      });
      continue;
    }

    if (subjectsOf(key, 'Together')!.length > 1) {
      refused.push({
        ...asked,
        code: 'together-lists-a-class',
        message: `${key} lists classes beside its entities, and a Together lists the entities its run() writes. `
          + 'A service writing them opens its own Together, or is handed what run() hands.',
      });
      continue;
    }

    const before = refused.length;
    const members = entitiesNamed(names, world, asked, refused);
    if (refused.length > before) continue;

    remoteMembers(members, world, asked, refused);
    scope.registerValue(key, frameOver(key, members, world));
  }

  if (registered > 0 && ambient.degraded) {
    world.log.warn(
      'This runtime has no async context: Together runs one at a time, and one opened inside another times out. '
        + 'On a Worker, add "nodejs_compat" to compatibility_flags.',
    );
  }
}

function frameOver(key: string, members: readonly Member[], world: FrameWorld): Frame {
  const sources = new Set(members.map((member) => world.sourceOf?.(member.name) ?? 'default'));
  const source = sources.size === 1 ? [...sources][0]! : undefined;
  if (world.transacted && source !== undefined && (world.transacts?.(source) ?? true)) {
    world.log.info(`${key} — transaction, source '${source}'`);

    return {
      run: <R>(fn: (entities: never) => Promise<R>) =>
        ambient.enterFrame(key, () =>
          world.transacted!(source, (factory) => inFrame(key, members, factory, world.rowsOf, fn as never))),
    };
  }

  const why = sources.size > 1
    ? members.map((one) => `${one.name} in '${world.sourceOf?.(one.name) ?? 'default'}'`).join(', ')
    : 'this storage hands out no transaction';
  world.log.info(`${key} — compensated: ${why} — no isolation`);

  return {
    run: <R>(fn: (entities: never) => Promise<R>): Promise<R> => ambient.enterFrame(key, async () => {
      const journal: Undo[] = [];
      const record = (member: { name: string; schema: SchemaView }, realization: Storage) =>
        world.rowsOf(member, recording(realization, member.name, member.schema, journal));
      try {
        return await inFrame(key, members, world.storageFactory!, record, fn as never);
      } catch (cause) {
        return unwind(journal, cause, world.log);
      }
    }),
  };
}

interface Frame {
  run<R>(fn: (entities: never) => Promise<R>): Promise<R>;
}
