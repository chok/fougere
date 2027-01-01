import type { CreateAppOptions } from '../../boot/CreateAppOptions.js';
import type { Extension } from '../../boot/Extension.js';
import type { InstalledFrond } from '../../boot/InstalledFrond.js';
import { Module } from '../../boot/Module.js';
import { Key } from '../../wire/Key.js';
import { ValueUses } from './ValueUses.js';
import { RisingValues } from './RisingValues.js';

/** An entity listed in `values:`: held as one value, read as the app rises, and handed to who asks for it. */
export class ValueModule extends Module {
  static override readonly keeps = 'value';

  static override extension({ values }: CreateAppOptions): Extension {
    return new RisingValues(values);
  }

  static override holds({ values }: CreateAppOptions, entity: string): boolean {
    return values?.sourceOf(entity) !== undefined;
  }

  override prepare({ frond, scope }: InstalledFrond): void {
    const {
      entityByName,
      findings,
      modules,
      options: { values },
    } = this.assembly;
    const isValue = (entity: string) => modules.holds(entity);

    findings.push(
      ...new ValueUses(frond, new Set(entityByName.keys()), isValue).refusals(),
    );
    for (const { name, entityClass } of frond.entities.filter((entity) =>
      isValue(entity.name),
    )) {
      scope.registerValue(Key.join('Env', entityClass.name), {
        read: () => values!.read(name, entityClass),
      });
    }
  }
}
