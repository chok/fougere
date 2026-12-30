import { Shapes, type Shape } from '../axis/shape/Shape.js';
import { Axes } from '../axis/Axes.js';
import type { FougereFieldAxes } from '../FougereFieldAxes.js';
import { FieldDeclarationValidator } from '../validator/FieldDeclarationValidator.js';
import { FieldValueValidator } from '../validator/FieldValueValidator.js';
import { isObject } from '../lib/utils.js';
import { dotted } from '../lib/ValidationResult.js';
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
