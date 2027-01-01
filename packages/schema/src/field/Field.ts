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

/** Options that give a value when the caller gives none. */
export interface DefaultOptions<T> {
  default: T;
}

/** What every word takes. */
export interface FieldOptions<T> extends Described, Partial<DefaultOptions<T>> {}

export interface FieldDeclaration extends FougereFieldAxes {
  shape: Shape;
}

/**
 * One field of an entity: its shape, and what each axis says of it.
 * Ex: `new Field({ shape: { type: 'string' }, role: { unique: true } })` is `unique(text())`.
 */
export interface Field<T = unknown> extends FougereFieldAxes {
  readonly _type?: T;
}

/** What `default` states on a field. */
export interface Default {
  lifecycle: { create: { value: unknown } };
}

export type Defaulted<O> = O extends DefaultOptions<unknown> ? Default : unknown;

/** The value a field holds. Ex: `string | null` for `nullable(text())`. */
export type ValueOf<F> =
  F extends Field<infer T>
    ? T | (F extends { shape: { type: readonly [unknown, 'null'] } } ? null : never)
    : never;

/** What a declaration states, as the type of its field says it. */
export type Stated<D> = { -readonly [K in keyof D & keyof FieldDeclaration]: D[K] };

export class Field<T = unknown> {
  readonly shape: Shape;

  constructor(init: FieldDeclaration, key?: string) {
    new FieldDeclarationValidator(init).assert(key);

    this.shape = init.shape;
    Object.assign(
      this,
      Object.fromEntries(Field.axisNames.map((name) => [name, init[name]])),
    );
  }

  private static get axisNames(): (keyof FieldDeclaration)[] {
    return Axes.names as (keyof FieldDeclaration)[];
  }

  static is(value: unknown): value is Field {
    return new FieldDeclarationValidator(value).verdict.success;
  }

  /** Ex: `Field.create(opts, ({ min, ...options }) => ({ shape: { type: 'string', minLength: min }, options }))`. */
  static create<
    T,
    Options extends object,
    const Declared extends FieldDeclaration & { options: FieldOptions<T> },
  >(
    opts: Options | undefined,
    declare: (options: Partial<Options>) => Declared,
  ): Field<T> & Stated<Declared> {
    if (opts !== undefined && !isObject(opts))
      throw new SchemaError('Options must go in an object, like { max: 200 }', {
        received: opts,
      });
    const { options, ...declaration } = declare(opts ?? {});

    return new Field<T>(declaration).withOptions(options) as Field<T> & Stated<Declared>;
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

  with(overrides: Partial<FieldDeclaration>): Field<T> {
    return new Field<T>({ ...this, ...overrides });
  }

  /** Refuses what the field already states otherwise. Ex: `text().withRule('unique', { role: { unique: true } })`. */
  withRule<const Added extends Partial<FieldDeclaration>>(
    rule: string,
    changes: Added,
  ): this & Stated<Added> {
    const { shape = this.shape, ...axes }: Partial<FieldDeclaration> = changes;
    const merged = Object.entries(axes).map(([axis, value]) => [
      axis,
      this.mergedAxis(rule, axis as keyof FougereFieldAxes, value),
    ]);

    return this.with({ shape, ...Object.fromEntries(merged) }) as this & Stated<Added>;
  }

  private mergedAxis(
    rule: string,
    axis: keyof FougereFieldAxes,
    added: unknown,
  ): unknown {
    const current = this.axis(axis);
    if (!isObject(added) || !isObject(current)) return added ?? current;

    for (const [key, value] of Object.entries(added)) {
      if (current[key] === undefined || dequal(current[key], value)) continue;
      throw new SchemaError(
        `rule: \`${rule}\` states ${axis}.${key} = ${JSON.stringify(value)}, but the field already states ${JSON.stringify(current[key])}. ` +
          'Apply one or the other, not both.',
      );
    }

    return { ...current, ...added };
  }

  private withOptions({
    default: value,
    description,
    ...unknown
  }: FieldOptions<T>): Field<T> {
    const [name] = Object.keys(unknown).filter(
      (key) => (unknown as Record<string, unknown>)[key] !== undefined,
    );
    if (name !== undefined) throw new SchemaError(`Unknown option '${name}'.`);
    if (value !== undefined && this.lifecycle?.create !== undefined)
      throw new SchemaError('The server fills this field, so it takes no default.');

    if (value === undefined && description === undefined) return this;

    return this.with({
      ...(description !== undefined && { shape: { ...this.shape, description } }),
      ...(value !== undefined && { lifecycle: { ...this.lifecycle, create: { value } } }),
    });
  }
}
