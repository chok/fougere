import type { InstalledFrond } from '../../boot/InstalledFrond.js';
import { Module } from '../../boot/Module.js';
import { Key } from '../../wire/Key.js';

/** `Collect<User>`: a parameter found by a class rather than read off the request. */
export class CollectorModule extends Module {
  static override readonly keeps = 'collector';

  /** Each collector under its own name; its port is bound with the providers. */
  override prepare(installed: InstalledFrond): void {
    const { collectors } = installed.frond;
    const collected = new Map(
      collectors.map(
        ({ typeName, extends: extended }) => [typeName, extended?.[1]] as const,
      ),
    );

    for (const [typeName, subject] of collected)
      if (subject) installed.scope.registerValue(Key.collected(typeName), subject);
    for (const collector of collectors)
      installed.registerClass(collector.ctor.name, collector);
    installed.sayRegistered(
      'collector',
      collectors.map((collector) => collector.typeName),
    );
  }
}
