import { Registry, type RegisterOptions } from '@fougere/registry';
import type { JsonSchema } from '../lib/JsonSchema.js';
import { Format } from '../lib/Format.js';
import { SHAPE_FORMAT } from './shape/ShapeFormat.js';
import type { Axis } from './Axis.js';
import type { Field } from '../field/Field.js';
import { Boundary } from './boundary/Boundary.js';
import { Lifecycle } from './lifecycle/Lifecycle.js';
import { Role } from './role/Role.js';

class AxisRegistry extends Registry<Axis> {
  private cachedFormat?: JsonSchema;

  override register(name: string, axis: Axis, options?: RegisterOptions): void {
    this.cachedFormat = undefined;
    super.register(name, axis, options);
  }

  override remove(name: string): void {
    this.cachedFormat = undefined;
    super.remove(name);
  }

  admitsAbsence(field: Field): boolean {
    return this.entries.some(([, axis]) => axis.admitsAbsence?.(field));
  }

  get fieldFormat(): JsonSchema {
    this.cachedFormat ??= this.entries
      .reduce(
        (format, [name, axis]) => format.cites(name, axis.format),
        Format.object('field').cites('shape', SHAPE_FORMAT),
      )
      .closed().schema;

    return this.cachedFormat;
  }
}

/**
 * The axes a field may have: `role`, `lifecycle`, `boundary`, and those a package adds.
 * Ex: `Axes.register('tenancy', Tenancy)`.
 */
export const Axes = new AxisRegistry('axis', 'call Axes.register(name, axis)', [
  ['role', Role],
  ['lifecycle', Lifecycle],
  ['boundary', Boundary],
]);
