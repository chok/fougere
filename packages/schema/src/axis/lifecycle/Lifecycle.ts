import { Format, type Accepted } from '../../lib/Format.js';
import { Generators } from './Generators.js';
import type { GeneratorRef } from './Generators.js';

export type LifecycleRules = Accepted<typeof Lifecycle.format>;
/**
 * What fills a field, when its row is created and when it changes.
 * Ex: `Lifecycle.of(field).update === 'forbidden'`.
 */
export class Lifecycle {
  static readonly CREATE = ['now', 'optional'] as const;
  static readonly UPDATE = ['now', 'forbidden'] as const;

  static readonly format = Format.of('axis/lifecycle')
    .key(
      'create',
      Format.either(
        Format.tokens(Lifecycle.CREATE),
        Format.exactlyOne({
          value: Format.anything,
          generate: Format.text.as<GeneratorRef>(),
        }),
      ),
    )
    .key('update', Format.tokens(Lifecycle.UPDATE))
    .closed();

  readonly create: { now?: true; optional?: true; value?: unknown; generate?: string } | undefined;
  readonly update: LifecycleRules['update'];

  private constructor({ create, update }: LifecycleRules = {}) {
    this.create = typeof create === 'string' ? { [create]: true } : create;
    this.update = update;
  }

  static admitsAbsence(field: { lifecycle?: LifecycleRules }): boolean {
    return this.of(field).create !== undefined;
  }

  static of(field: { lifecycle?: LifecycleRules }): Lifecycle {
    return new Lifecycle(field.lifecycle);
  }

  initialValue(instant: number): { value: unknown } | undefined {
    const { create } = this;
    if (create?.now) return { value: new Date(instant) };
    if (create?.generate) return { value: Generators.resolve(create.generate)() };

    return create && 'value' in create ? { value: structuredClone(create.value) } : undefined;
  }
}

declare module '../../FougereFieldAxes.js' {
  interface FougereFieldAxes {
    readonly lifecycle?: LifecycleRules;
  }
}
