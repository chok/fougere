import { describe, it, expect } from 'vitest';
import type { App } from '@fougere/core';
import { Visibility, type SchemaView } from '@fougere/schema';
import { EntityAddress } from '../door/EntityAddress.js';
import type { CheckOptions } from './CheckOptions.js';
import { CreatedRows } from './CreatedRows.js';

/** What may leave, checked against what the entity says may leave, when the address creates rows. */
export function checkOutput(
  app: App,
  entity: SchemaView,
  options: CheckOptions = {},
): void {
  const address = new EntityAddress(app, entity);
  if (!address.serves('create')) return;
  const rows = new CreatedRows(address, options);
  const fields = entity.getFields();
  const visible = new Visibility(fields).output;
  const closed = Object.keys(fields).filter((name) => !Object.hasOwn(visible, name));

  describe(`${entity.name} — what leaves it`, () => {
    it(
      closed.length > 0
        ? `keeps ${closed.join(', ')} in`
        : 'closes no field, and says so',
      async (context) => {
        expect(
          Object.keys(await rows.row(context)).filter((name) => closed.includes(name)),
        ).toEqual([]);
      },
    );

    it('answers with fields the entity declares, and no others', async (context) => {
      expect(
        Object.keys(await rows.row(context)).filter(
          (name) => !Object.hasOwn(fields, name),
        ),
      ).toEqual([]);
    });
  });
}
