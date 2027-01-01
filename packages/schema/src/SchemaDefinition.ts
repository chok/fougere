import type { Fields } from './field/Fields.js';
import { FieldSet } from './field/FieldSet.js';

import type { EntityDeclarations } from './entity/EntityDeclarations.js';
import type { PreviousNames } from './entity/PreviousNames.js';
import { EntityAdapterSet } from './entity/EntityAdapterSet.js';
import { SchemaDerivation } from './SchemaDerivation.js';
import type { ValidateOptions } from './validator/ValidateOptions.js';
import type { SchemaView } from './SchemaView.js';
import { SchemaConstraints } from './SchemaConstraints.js';
import { SchemaError } from './SchemaError.js';
import type { ConstraintKind } from './SchemaConstraints.js';

type SchemaState = Pick<
  SchemaDefinition,
  | 'fields'
  | 'adapterSet'
  | 'opts'
  | 'previous'
  | 'derivation'
  | 'anchored'
  | 'constraints'
>;

export interface SchemaDeclaration<TFields extends Fields> {
  fields: TFields;
  opts?: ValidateOptions;
  constraints?: SchemaConstraints;
}

type NameMap = ReadonlyMap<string, string>;

export class SchemaDefinition {
  readonly fields: Fields;
  readonly adapterSet: EntityAdapterSet;
  readonly opts: ValidateOptions;
  readonly previous: PreviousNames<Fields> | undefined;
  readonly derivation: SchemaDerivation | undefined;
  readonly anchored: boolean;
  readonly constraints: SchemaConstraints;

  private constructor(state: SchemaState) {
    this.fields = state.fields;
    this.adapterSet = state.adapterSet;
    this.opts = state.opts;
    this.previous = state.previous;
    this.derivation = state.derivation;
    this.anchored = state.anchored;
    this.constraints = state.constraints;
  }

  private static cutFrom(
    state: Omit<SchemaState, 'previous' | 'anchored'>,
  ): SchemaDefinition {
    return new SchemaDefinition({ ...state, previous: undefined, anchored: false });
  }

  private with(state: Partial<SchemaState>): SchemaDefinition {
    return new SchemaDefinition({ ...this, ...state });
  }

  static create(declaration: SchemaDeclaration<Fields>): SchemaDefinition {
    return SchemaDefinition.cutFrom({
      fields: FieldSet.judged(declaration.fields),
      adapterSet: EntityAdapterSet.none,
      opts: declaration.opts ?? {},
      derivation: undefined,
      constraints: declaration.constraints ?? SchemaConstraints.none,
    });
  }

  declare(declarations: EntityDeclarations<Fields>): SchemaDefinition {
    const adapterSet = EntityAdapterSet.create(declarations.adapters);
    this.assertKnown('declares', [
      ...adapterSet.fieldNames,
      ...Object.keys(declarations.previous ?? {}),
    ]);
    const { unique = this.constraints.unique, index = this.constraints.index } =
      declarations;
    const split = FieldSet.split(this.fields, { unique, index });
    new FieldSet(split.fields).refuseSecondPrimary();

    return this.with({
      fields: split.fields,
      adapterSet: EntityAdapterSet.merge([this.adapterSet, adapterSet]),
      previous: declarations.previous ?? this.previous,
      constraints: new SchemaConstraints(split),
    });
  }

  anchor(): SchemaDefinition {
    return this.with({ anchored: true });
  }

  pick(keys: readonly string[], root: SchemaView): SchemaDefinition {
    this.assertKnown('pick', keys);

    return this.select(new Map(keys.map((key) => [key, key])), root);
  }

  omit(keys: readonly string[], root: SchemaView): SchemaDefinition {
    this.assertKnown('omit', keys);
    const remaining = Object.keys(this.fields).filter((key) => !keys.includes(key));

    return this.select(new Map(remaining.map((key) => [key, key])), root);
  }

  rename(mapping: Record<string, string>, root: SchemaView): SchemaDefinition {
    this.assertKnown('rename', Object.keys(mapping));
    const names = Object.keys(this.fields).map(
      (key) => [key, Object.hasOwn(mapping, key) ? mapping[key]! : key] as const,
    );

    return this.select(new Map(names), root);
  }

  private select(names: NameMap, root: SchemaView): SchemaDefinition {
    const fields: Fields = {};
    for (const [from, to] of names) {
      if (Object.hasOwn(fields, to)) this.refuseSameName(to, names);
      fields[to] = this.fields[from]!;
    }
    const newName = (key: string) => names.get(key);

    return SchemaDefinition.cutFrom({
      fields,
      adapterSet: this.adapterSet.rename(newName),
      opts: this.opts,
      derivation: this.derivationFrom(root).rename(newName),
      constraints: this.constraints.rename(newName),
    });
  }

  private refuseSameName(name: string, names: NameMap): never {
    const fields = [...names]
      .filter(([, to]) => to === name)
      .map(([from]) => `\`${from}\``);
    throw new SchemaError(
      `rename(): ${fields.join(' and ')} would both be called \`${name}\`. Give one of them another name.`,
    );
  }

  partial(root: SchemaView): SchemaDefinition {
    return SchemaDefinition.cutFrom({
      fields: { ...this.fields },
      adapterSet: this.adapterSet,
      opts: { ...this.opts, patch: true },
      derivation: this.derivationFrom(root),
      constraints: this.constraints,
    });
  }

  extend(extra: Fields, root: SchemaView): SchemaDefinition {
    const fields = { ...this.fields, ...FieldSet.judged(extra) };
    new FieldSet(fields).refuseSecondPrimary();

    return SchemaDefinition.cutFrom({
      fields,
      adapterSet: this.adapterSet,
      opts: this.opts,
      derivation: this.derivationFrom(root),
      constraints: this.constraints,
    });
  }

  static merge(views: readonly SchemaView[]): SchemaDefinition {
    const fields: Fields = {};
    let opts: ValidateOptions = {};
    const groups: Record<ConstraintKind, (readonly string[])[]> = {
      unique: [],
      index: [],
    };
    for (const view of views) {
      Object.assign(fields, view.getFields());
      opts = { ...opts, ...view.getOpts() };
      groups.unique.push(...view.getUnique());
      groups.index.push(...view.getIndex());
    }

    return SchemaDefinition.cutFrom({
      fields,
      adapterSet: EntityAdapterSet.merge(
        views.map((view) => EntityAdapterSet.create(view.getAdapters())),
      ),
      opts,
      derivation: undefined,
      constraints: new SchemaConstraints(groups),
    });
  }

  private assertKnown(operation: string, keys: readonly string[]): void {
    const unknown = keys.filter((key) => !Object.hasOwn(this.fields, key));
    if (unknown.length === 0) return;

    throw new SchemaError(
      `${operation}(): unknown field ${unknown.map((s) => `\`${s}\``).join(', ')}. ` +
        `This schema carries ${Object.keys(this.fields).join(', ')}.`,
    );
  }

  private derivationFrom(root: SchemaView): SchemaDerivation {
    if (!this.anchored && this.derivation) return this.derivation;

    return SchemaDerivation.first(root, this.fields);
  }
}
