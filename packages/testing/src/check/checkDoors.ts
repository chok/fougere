import type { App } from '@fougere/core';
import type { SchemaView } from '@fougere/schema';
import type { DoorOptions } from './CheckOptions.js';
import { DoorsCheck } from './DoorsCheck.js';

/** One entity, every door the app opens, the same answers — for the operations its address serves. */
export function checkDoors(
  app: App,
  entity: SchemaView,
  options: DoorOptions = {},
): void {
  new DoorsCheck(app, entity, options).register();
}
