import { describe, it, expect } from 'vitest';
import { createLocalRunner, type App } from '@fougere/core';
import { Invocation } from '@fougere/core/contract';
import { answer } from '@fougere/app/answer';
import { lowerFirst, type SchemaView } from '@fougere/schema';
import { listQuery, findQuery, mutationFor, at } from './gql.js';
import { sampleInput } from './sample.js';
import type { DoorOptions } from './DoorOptions.js';
import type { DoorInput } from './DoorInput.js';
import { Served } from './facades/Served.js';

function rowsOf(value: unknown): unknown {
  if (Array.isArray(value)) return [...value];
  const page = value as { items?: unknown } | null;

  return page && typeof page === 'object' && 'items' in page ? page.items : value;
}

const wire = (value: unknown): unknown => JSON.parse(JSON.stringify(value ?? null));

function written(value: unknown, sent: Record<string, unknown>): unknown {
  const row = value as Record<string, unknown> | null;
  if (!row || typeof row !== 'object') return wire(row);

  return wire(Object.fromEntries(Object.keys(sent).map((key) => [key, row[key]])));
}

interface Facades {
  local: (op: string, call?: DoorInput) => Promise<unknown>;
  rpc: (op: string, call?: DoorInput) => Promise<unknown>;
  rest: (op: string, call?: DoorInput) => Promise<unknown>;
  graphql: (op: string, call?: DoorInput) => Promise<unknown>;
}

export interface DoorContractCase {
  /** What this case proves — becomes the test name. */
  name: string;
  /** Any declared operation, CRUD or custom. */
  operation: string;
  input?: DoorInput;
  /** The protocol envelopes are removed before this value is compared. */
  expected: unknown;
}

type Door = keyof Facades;

/** The doors this app opens: its own and the call envelope always, REST and GraphQL when `protocols:` names them. */
function doorsOf(app: App): Door[] {
  return ['local', 'rpc', ...(app.protocols.rest ? ['rest' as const] : []), ...(app.protocols.graphql ? ['graphql' as const] : [])];
}

/** One entity, every door the app opens, the same answers — for the operations its address serves. */
export function checkDoors(app: App, entity: SchemaView, options: DoorOptions = {}): void {
  const name = lowerFirst(entity.name ?? '');
  const facades = facadesOf(app, entity, name, options.surface);
  const served = Served.at(app, name, options.surface);
  const doors = doorsOf(app);
  const inputOf = () => sampleInput(entity, options.given ?? {}, options);
  const seeded = (...operations: string[]) => served.has('create') && operations.every((operation) => served.has(operation));
  const agree = (answers: unknown[]) => {
    const [local, ...others] = answers;
    for (const [index, other] of others.entries()) expect(other, `${doors[index + 1]} ≠ local`).toEqual(local);
  };
  const created = async (context: { skip: (note: string) => never }, input: Record<string, unknown>): Promise<unknown> => {
    try {
      return await facades.local('create', { input });
    } catch (error) {
      if (!served.declines('create', error)) throw error;

      return context.skip(`${name}.create declined a generated row (${(error as { code: string }).code}): state it with given`);
    }
  };
  if (!seeded() || doors.length < 2) return;

  describe(`${entity.name} — the facades agree`, () => {
    it('on create, over what the caller sent', async (context) => {
      const sent = inputOf();
      await created(context, sent);
      const answers = await Promise.all(doors.map((door) => facades[door]('create', { input: sent })));

      agree(answers.map((answer) => written(answer, sent)));
    });

    if (seeded('list')) {
      it('on list', async (context) => {
        await created(context, inputOf());
        const answers = await Promise.all(doors.map(async (door) => wire(rowsOf(await facades[door]('list')))));
        if ((answers[0] as unknown[]).length === 0) context.skip(`${name}.list answers none of the rows ${name}.create made`);

        agree(answers);
      });
    }

    if (seeded('findById')) {
      it('on findById', async () => {
        const row = await facades.local('create', { input: inputOf() }) as { id: string };

        agree(await Promise.all(doors.map(async (door) => wire(await facades[door]('findById', { id: row.id })))));
      });
    }

    if (seeded('update')) {
      it('on update, over what the caller sent', async () => {
        const rows = await Promise.all(doors.map(() => facades.local('create', { input: inputOf() }))) as { id: string }[];
        const patch = inputOf();
        const answers = await Promise.all(doors.map((door, index) => facades[door]('update', { id: rows[index]!.id, input: patch })));

        agree(answers.map((answer) => written(answer, patch)));
      });
    }

    if (seeded('delete')) {
      it('on delete', async () => {
        const rows = await Promise.all(doors.map(() => facades.local('create', { input: inputOf() }))) as { id: string }[];
        const answers = await Promise.all(doors.map((door, index) => facades[door]('delete', { id: rows[index]!.id })));

        const onTheWire = answers.map((answer) => (answer === undefined || answer === null ? true : wire(answer)));
        expect(new Set(onTheWire).size, `the facades disagree: ${JSON.stringify(onTheWire)}`).toBe(1);
      });
    }

    it('on a refusal', async () => {
      const bad = { ...inputOf(), __unknown__: 'x' };
      const refusals = await Promise.all(doors.map((door) => refused(() => facades[door]('create', { input: bad }))));

      expect(refusals[0], 'local accepted a body outside the contract').toBe(true);
      expect(refusals, `the facades disagree: ${JSON.stringify(refusals)}`).toEqual(doors.map(() => true));
    });
  });
}

/** Run one hand-written invocation contract through every facade. */
export function checkDoorContract(
  app: App,
  entity: SchemaView,
  cases: readonly DoorContractCase[],
  options: Pick<DoorOptions, 'surface'> = {},
): void {
  const name = lowerFirst(entity.name ?? '');
  const facades = facadesOf(app, entity, name, options.surface);
  const names = ['local', 'rpc', 'rest', 'graphql'] as const;

  describe(`${entity.name} — its invocation contract crosses every facade`, () => {
    for (const one of cases) {
      it(one.name, async () => {
        const answers = await Promise.all(names.map((facade) => facades[facade](one.operation, one.input)));
        for (const [index, answer] of answers.entries()) {
          expect(wire(answer), `${names[index]} disagrees with the canonical invocation`).toEqual(wire(one.expected));
        }
      });
    }
  });
}

async function refused(call: () => Promise<unknown>): Promise<boolean> {




  try { await call(); return false; } catch { return true; }
}

function facadesOf(app: App, entity: SchemaView, name: string, surface?: string): Facades {
  const run = createLocalRunner(app, surface);
  const state: Record<string, unknown> = {};

  const invocation = (call: DoorInput = {}) => ({
    ...Invocation.empty,
    ...(call.id !== undefined ? { params: { id: call.id } } : {}),
    ...(call.input !== undefined ? { input: call.input } : {}),
  });

  return {
    local: (op, call) => run({ address: name, op }, invocation(call)),

    rpc: async (op, call) => {
      const sent = { jsonrpc: '2.0', id: 1, method: `${name}.${op}`, params: invocation(call) };
      const response = await answer(app, new Request('http://localhost/_fougere/call', { method: 'POST', body: JSON.stringify(sent) }), { state });
      const answered = await response!.json() as { result?: unknown; error?: { message: string } };
      if (answered.error) throw new Error(answered.error.message);

      return answered.result;
    },

    rest: async (op, call) => {
      const { tableOf } = await import('@fougere/adapter-rest');
      const row = tableOf(app).find((one) => one.route.address === name && one.route.operationName === op);
      if (!row) throw new Error(`[checkDoors] REST serves no ${name}.${op}`);
      const path = row.segments.map((segment) => (segment.startsWith(':') ? call?.id ?? '' : segment)).join('/');

      const response = await answer(app, new Request(`http://localhost/${path}`, {
        method: row.route.method,
        ...(call?.input !== undefined && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(call.input) }),
      }), { state });
      if (!response || response.status >= 400) throw new Error(`[checkDoors] REST answered ${response?.status ?? 'nothing'} on ${name}.${op}`);

      return response.status === 204 ? undefined : response.json();
    },

    graphql: async (op, call) => {
      const { executeOn, schemaOf } = await import('@fougere/adapter-graphql');
      const schema = schemaOf(app as never) as never;
      const built = op === 'list' ? listQuery(schema, entity)
        : op === 'findById' ? findQuery(schema, entity, call?.id ?? '')
        : mutationFor(schema, entity, op, { id: call?.id, input: call?.input });
      if (!built) throw new Error(`[checkDoors] GraphQL serves no ${entity.name} ${op}`);

      const answer = await executeOn(app as never, { query: built.query, state });
      if (answer.errors?.length) throw new Error(`[checkDoors] GraphQL: ${answer.errors[0]!.message}`);

      return at(answer.data, built.at);
    },
  };
}
