import { describe, it, expect } from 'vitest';
import { createLocalRunner, Invocation, type App } from '@fougere/core';
import { Cases, type SchemaView } from '@fougere/schema';
import { EntityAddress } from '../door/EntityAddress.js';
import type { CheckOptions } from './CheckOptions.js';
import { CreatedRows } from './CreatedRows.js';
import { verdictOf } from './verdictOf.js';

/** The contract an entity declares, posed to the operations its address serves. */
export function checkContract(
  app: App,
  entity: SchemaView,
  options: CheckOptions = {},
): void {
  const address = new EntityAddress(app, entity);
  const operationOf = ({ patch }: { patch: boolean }) => (patch ? 'update' : 'create');
  if (!address.serves('create') && !address.serves('update')) return;
  const cases = Cases.fromSchema(
    entity,
    new CreatedRows(address, options).body(),
  ).all.filter((one) => address.serves(operationOf(one)));
  const run = createLocalRunner(app);

  describe(`${entity.name} — the contract it declares`, () => {
    for (const { why, input, patch, expect: expected } of cases) {
      it(why, async () => {
        const op = operationOf({ patch });
        const params = patch ? { [address.rowParameter(op)]: '__absent__' } : {};
        const verdict = await verdictOf(() =>
          run(
            { address: address.name, op },
            { ...Invocation.empty, params, input },
          ).catch((error: unknown) => {
            if (!address.declines(op, error)) throw error;
          }),
        );

        expect(
          Cases.holds(expected, verdict),
          `${JSON.stringify(verdict)} — sent: ${JSON.stringify(input)}`,
        ).toBe(true);
      });
    }
  });
}
