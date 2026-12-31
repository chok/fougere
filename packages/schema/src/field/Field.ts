import { dequal } from 'dequal';
import { Shapes, type Shape } from '../axis/shape/Shape.js';
import { Axes } from '../axis/Axes.js';
import type { FougereFieldAxes } from '../FougereFieldAxes.js';
import { FieldDeclarationValidator } from '../validator/FieldDeclarationValidator.js';
import { isObject } from '../lib/utils.js';
import { SchemaError } from '../SchemaError.js';

export interface Described {
  description?: string;
}

export interface Shared<T> extends Described {
  default?: T;
}

export interface FieldDeclaration extends FougereFieldAxes {
  shape: Shape;
}

/**
 * One field of an entity: its shape, and what each axis says of it.
 * Ex: `new Field({ shape: { type: 'string' }, role: { unique: true } })` is `unique(text())`.
 */
export interface Field<T = unknown, Marks extends string = never> extends FougereFieldAxes {
  readonly _type?: T;
  _marks?(marks: Marks): void;
}

export type Defaulted<O> = O extends { default: unknown } ? 'filled' : never;

export class Field<T = unknown, Marks extends string = never> {
  readonly shape: Shape;

  constructor(init: FieldDeclaration, key?: string) {
    FieldDeclarationValidator.of(init).assert(key);

    this.shape = init.shape;
    Object.assign(this, Object.fromEntries(Field.axisNames.map((name) => [name, init[name]])));
  }

  private static get axisNames(): (keyof FieldDeclaration)[] {
    return Axes.names as (keyof FieldDeclaration)[];
  }

  static is(value: unknown): value is Field {
    return FieldDeclarationValidator.of(value).verdict.success;
  }

  axis(name: keyof FieldDeclaration): unknown {
    return (this satisfies FieldDeclaration)[name];
  }

  get axes(): Record<string, unknown> {
    return Object.fromEntries(
      Field.axisNames
        .map((name) => [name, this.axis(name)])
        .filter(([, value]) => value !== undefined),
    );
  }

  /**
   * A person may leave it blank.
   * Ex: `nullable(text())`, or `text({ default: 'Hi' })`.
   */
  canBeEmpty(): boolean {
    return Shapes.isNullable(this.shape) || this.lifecycle?.create !== undefined;
  }

  hasAxes(): boolean {
    return Field.axisNames.some((name) => this.axis(name) !== undefined);
  }

  with<U = T, Added extends string = never>(overrides: Partial<FieldDeclaration>): Field<U, Marks | Added> {
    return new Field<U, Marks | Added>({ ...this, ...overrides });
  }

  withRule(rule: string, changes: Partial<FieldDeclaration>): Field {
    const { shape = this.shape, ...axes } = changes;
    const merged = Object.entries(axes).map(([axis, value]) => [axis, this.mergedAxis(rule, axis as keyof FougereFieldAxes, value)]);

    return this.with({ shape, ...Object.fromEntries(merged) });
  }

  private mergedAxis(rule: string, axis: keyof FougereFieldAxes, added: unknown): unknown {
    const current = this.axis(axis);
    if (!isObject(added) || !isObject(current)) return added ?? current;

    for (const [key, value] of Object.entries(added)) {
      if (current[key] === undefined || dequal(current[key], value)) continue;
      throw new SchemaError(
        `rule: \`${rule}\` states ${axis}.${key} = ${JSON.stringify(value)}, but the field already states ${JSON.stringify(current[key])}. `
        + 'Apply one or the other, not both.',
      );
    }

    return { ...current, ...added };
  }

  setShared<O extends Shared<T> = never>(opts?: O): Field<T, Marks | Defaulted<O>> {
    if (opts === undefined) return this;

    if (!isObject(opts)) throw new SchemaError('Options must go in an object, like { max: 200 }', { received: opts });

    const overrides: Partial<FieldDeclaration> = {
      ...(opts.description !== undefined
        ? { shape: { ...this.shape, description: opts.description } }
        : {}),
      ...(opts.default !== undefined
        ? { lifecycle: { ...this.lifecycle, create: { value: opts.default } } }
        : {}),
    };

    return Object.keys(overrides).length ? this.with<T, Defaulted<O>>(overrides) : this;
  }
}
