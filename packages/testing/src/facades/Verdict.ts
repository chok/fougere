import { describe, it, expect } from 'vitest';
import { createLocalRunner, validationErrorsOf, type App } from '@fougere/core';
import { Invocation } from '@fougere/core/contract';
import { lowerFirst, Visibility, type SchemaView, type ValidationError } from '@fougere/schema';
import { Cases } from '@fougere/schema';
import { derivedCases } from '../derive.js';
import { sampleInput, replaySeed } from '../sample.js';
import type { CheckOptions } from './CheckOptions.js';
import { Served } from './Served.js';

/** The one shape both the local validator and a facade already speak. */
export interface Verdict {
  success: boolean;
  errors?: ValidationError[];
}

/** What a facade answers, in the shape a verdict is compared in. */
export async function verdictOf(call: () => Promise<unknown>): Promise<Verdict> {
  try {
    await call();

    return { success: true };
  } catch (error) {
    const refusals = validationErrorsOf(error);
    if (!refusals) throw error;

    return { success: false, errors: refusals };
  }
}

function opsFor(entity: SchemaView): { create: string; update: string; name: string } {
  const name = lowerFirst(entity.name ?? '');

  return { name, create: 'create', update: 'update' };
}

/** The declared contract, posed to the façade that will receive it, for the operations it serves. */
export function checkContract(app: App, entity: SchemaView, options: CheckOptions = {}): void {
  const { name, create, update } = opsFor(entity);
  const run = createLocalRunner(app);
  const served = Served.at(app, name);
  const table = derivedCases(entity, options.given ?? {}, options).filter((one) => served.has(one.patch ? update : create));
  if (table.length === 0) return;

  describe(`${entity.name} — the contract it declares`, () => {
    for (const one of table) {
      it(one.why, async () => {
        const operation = one.patch ? update : create;
        const verdict = await verdictOf(() => run(
          { address: name, op: operation },
          { ...Invocation.empty, params: one.patch ? { id: '__absent__' } : {}, input: one.input },
        ).catch((error: unknown) => {
          if (served.declines(operation, error)) return undefined;
          throw error;
        }));

        expect(Cases.holds(one.expect, verdict), `${JSON.stringify(verdict)} — replay: ${replaySeed()}`).toBe(true);
      });
    }
  });
}

/** What may leave, checked against what the entity says may leave, when the address creates rows. */
export function checkOutput(app: App, entity: SchemaView, options: CheckOptions = {}): void {
  const { name, create } = opsFor(entity);
  const run = createLocalRunner(app);
  const served = Served.at(app, name);
  if (!served.has(create)) return;
  const allowed = new Set(Object.keys(Visibility.of(entity.getFields()).output));
  const closed = Object.keys(entity.getFields()).filter((field) => !allowed.has(field));
  const created = async (skip: (note: string) => void): Promise<Record<string, unknown>> => {
    try {
      return await run(
        { address: name, op: create },
        { ...Invocation.empty, input: sampleInput(entity, options.given ?? {}, options) },
      ) as Record<string, unknown>;
    } catch (error) {
      if (!served.declines(create, error)) throw error;
      skip(`${name}.${create} declined a generated row (${(error as { code: string }).code}): state it with given`);

      return {};
    }
  };

  describe(`${entity.name} — what leaves it`, () => {
    it(closed.length > 0 ? `keeps ${closed.join(', ')} in` : 'closes no field, and says so', async (context) => {
      const row = await created((note) => context.skip(note));

      expect(Object.keys(row).filter((field) => closed.includes(field))).toEqual([]);
    });

    it('answers with fields the entity declares, and no others', async (context) => {
      const row = await created((note) => context.skip(note));

      expect(Object.keys(row).every((field) => field in entity.getFields())).toBe(true);
    });
  });
}
