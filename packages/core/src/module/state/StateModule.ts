import type { CreateAppOptions } from '../../boot/CreateAppOptions.js';
import { Module } from '../../boot/Module.js';
import type { FrondDescriptor } from '../../descriptor/FrondDescriptor.js';
import type { DoorKeeping } from '../../entry/door.js';
import { StateKeeping } from './StateKeeping.js';
import { States } from './States.js';

/** `state:`: what a caller keeps between two requests, read as one arrives at a door and written before it is answered. */
export class StateModule extends Module {
  static override readonly keeps = 'state';

  private keeping: StateKeeping | undefined;

  static override fronds({ state }: CreateAppOptions): readonly FrondDescriptor[] {
    return States.frondsOf(States.declared(state));
  }

  override async open(): Promise<void> {
    const { options, membership, findings } = this.assembly;

    this.keeping = await StateKeeping.open(
      States.declared(options.state),
      (entity) => membership.storageFor(entity),
      findings,
    );
  }

  override atDoor(): DoorKeeping | undefined {
    return this.keeping;
  }
}
