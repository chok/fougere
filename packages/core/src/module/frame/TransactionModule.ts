import type { SchemaView } from '@fougere/schema';
import type { InstalledFrond } from '../../boot/InstalledFrond.js';
import { Module, type EntityRows } from '../../boot/Module.js';
import { ambient } from '../../slots.js';
import type { Storage } from '../../storage/Storage.js';
import { FrameGuard } from './FrameGuard.js';
import { Frames } from './Frames.js';

/** `Transaction<[Account, Ledger]>`: handed to who asks for it, and refusing the writes it could not take back. */
export class TransactionModule extends Module {
  static override readonly keeps = 'transaction';

  override rows({ name }: EntityRows, inner: Storage): Storage {
    return new FrameGuard(name).guard(inner);
  }

  override provide({ frond, scope, log }: InstalledFrond): void {
    const asked = frond.classes.flatMap(({ deps, filePath }) =>
      deps.map((key) => ({ key, filePath })),
    );
    const rowsOf = (owner: string, name: string, schema: SchemaView) =>
      this.assembly.installed.get(owner)!.storages.rowsOf({ name, schema });

    new Frames(
      {
        ...this.assembly,
        opener: frond,
        hasAsyncContext: !ambient.degraded,
        rowsOf,
        log,
      },
      scope,
    ).register(asked);
  }
}
