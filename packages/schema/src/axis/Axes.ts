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

  /** The document a field declaration is judged against, rebuilt the next time one arrives. */
  get fieldFormat(): JsonSchema {
    this.cachedFormat ??= this.entries
      .reduce((format, [name, axis]) => format.cites(name, axis.format), Format.of('field').cites('shape', SHAPE_FORMAT))
      .closed().schema as JsonSchema;

    return this.cachedFormat;
  }
}

/**
 * The axes this process reads.
 * Ex: `Axes.register('tenancy', Tenancy)`, from a `vocabulary/` file.
 */
export const Axes = new AxisRegistry('axis', 'call Axes.register(name, axis)', [
  ['role', Role],
  ['lifecycle', Lifecycle],
  ['boundary', Boundary],
]);
