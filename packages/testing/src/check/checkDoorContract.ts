import { describe, it, expect } from 'vitest';
import type { App } from '@fougere/core';
import type { SchemaView } from '@fougere/schema';
import type { DoorInput } from '../door/DoorInput.js';
import { EntityAddress } from '../door/EntityAddress.js';
import type { DoorOptions } from './CheckOptions.js';
import { DoorsCheck } from './DoorsCheck.js';

export interface DoorContractCase {
  /** What this case proves — becomes the test name. */
  name: string;
  /** Any declared operation, CRUD or custom. */
  operation: string;
  input?: DoorInput;
  /** The protocol envelopes are removed before this value is compared. */
  expected: unknown;
}

/** Run one hand-written invocation contract through every facade. */
export function checkDoorContract(
  app: App,
  entity: SchemaView,
  cases: readonly DoorContractCase[],
  { surface }: Pick<DoorOptions, 'surface'> = {},
): void {
  const doors = DoorsCheck.every(new EntityAddress(app, entity, surface));

  describe(`${entity.name} — its invocation contract crosses every facade`, () => {
    for (const { name, operation, input, expected } of cases) {
      it(name, async () => {
        for (const door of doors) {
          expect(
            DoorsCheck.wire(await door.call(operation, input)),
            `${door.name} disagrees with the canonical invocation`,
          ).toEqual(DoorsCheck.wire(expected));
        }
      });
    }
  });
}
