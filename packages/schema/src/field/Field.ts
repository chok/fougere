import { Shapes, type Shape } from '../axis/shape/Shape.js';
import { Axes } from '../axis/Axes.js';
import type { FougereFieldAxes } from '../FougereFieldAxes.js';
import { FieldDeclarationValidator } from '../validator/FieldDeclarationValidator.js';
import { FieldValueValidator } from '../validator/FieldValueValidator.js';
import { isObject } from '../lib/utils.js';
import { dotted } from '../lib/ValidationResult.js';
import { SchemaError } from '../SchemaError.js';

/** The sentence any word admits, whatever it shapes — a relation and a date carry one too. */
export interface Described {
  description?: string;
}

/** And a value it is born with, for the words that shape one. `many()` has none to hold. */
export interface Shared<T> extends Described {
  default?: T;
}

export interface FieldDeclaration extends FougereFieldAxes {
  shape: Shape;
}

/** A field: its shape, and one member per registered axis. */
export interface Field<T = unknown, Marks extends string = never> extends FougereFieldAxes {
  readonly _type?: T;
  _marks?(marks: Marks): void;
}

/** The mark a `default` sets: a field born with a value is filled for whoever creates a row. */
export type Defaulted<O> = O extends { default: unknown } ? 'filled' : never;

export class Field<T = unknown, Marks extends string = never> {
  readonly shape: Shape;

  constructor(init: FieldDeclaration, key?: string) {
    const verdict = FieldDeclarationValidator.of(init).verdict;

    if (!verdict.success) {
      throw new SchemaError(
        `${key ? `Field '${key}': ` : ''}` +
          verdict.errors.map((e) => (e.path.length > 0 ? `${dotted(e.path)}: ${e.message}` : e.message)).join('; '),
      );
    }

    this.shape = init.shape;

    for (const name of Field.axisNames) {
      Object.defineProperty(this, name, {
        value: init[name], writable: true, enumerable: true, configurable: true,
      });
    }

    const create = this.lifecycle?.create;
    if (typeof create === 'object' && create !== null && 'value' in create) {
      const defaultVerdict = FieldValueValidator.of(this).validate(create.value);
      if ('message' in defaultVerdict)
        throw new SchemaError(
          `${key ? `Field '${key}': ` : ''}the default ${JSON.stringify(create.value)} is not valid: ${defaultVerdict.message}.`,
        );
    }
  }

  private static get axisNames(): (keyof FieldDeclaration)[] {
    return Axes.names as (keyof FieldDeclaration)[];
  }

  static is(value: unknown): value is Field {
    return FieldDeclarationValidator.of(value).verdict.success;
  }

  /** What the field declares on one axis, read by name. */
  axis(name: keyof FieldDeclaration): unknown {
    return (this satisfies FieldDeclaration)[name];
  }

  /** Every axis it declares, and nothing for the ones it says nothing on. */
  get axes(): Record<string, unknown> {
    return Object.fromEntries(
      Field.axisNames
        .map((name) => [name, this.axis(name)])
        .filter(([, value]) => value !== undefined),
    );
  }

  /** Whether a person may leave it blank: it takes `null`, or something else fills it. */
  canBeEmpty(): boolean {
    return Shapes.isNullable(this.shape) || this.lifecycle?.create !== undefined;
  }

  /** Whether it states anything at all beside its shape. */
  hasAxes(): boolean {
    return Field.axisNames.some((name) => this.axis(name) !== undefined);
  }

  with<U = T, Added extends string = never>(overrides: Partial<FieldDeclaration>): Field<U, Marks | Added> {
    return new Field<U, Marks | Added>({ ...this, ...overrides });
  }

  /** Applies the options every word admits: `description` and `default`. */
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
