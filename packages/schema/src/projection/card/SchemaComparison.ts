import { dequal } from 'dequal';
import { Axes } from '../../axis/Axes.js';
import { Shapes } from '../../axis/shape/Shape.js';
import type { Change } from './Change.js';
import type { Diff } from './Diff.js';
import type { DiffOptions } from './DiffOptions.js';
import type { FieldDescriptor } from './FieldDescriptor.js';
import type { RenameCandidate } from './RenameCandidate.js';
import type { SchemaDescriptor } from './SchemaDescriptor.js';
import type { TypeSet } from './TypeSet.js';

/** The fields a description states, by name, and whether each is required. */
class DescribedFields {
  readonly names: readonly string[];

  private readonly fields: ReadonlyMap<string, FieldDescriptor>;

  private readonly required: ReadonlySet<string>;

  constructor({ properties = {}, required = [] }: Partial<SchemaDescriptor>) {
    this.fields = new Map(Object.entries(properties));
    this.names = [...this.fields.keys()];
    this.required = new Set(required);
  }

  get(name: string): FieldDescriptor | undefined {
    return this.fields.get(name);
  }

  requires(name: string): boolean {
    return this.required.has(name);
  }
}

/**
 * Two descriptions of the same entity, the first one older.
 * Ex: `new SchemaComparison(v1, v2, { renamed: { body: 'content' } }).diff()`.
 *
 * Documented: [how a schema moves](https://fougere.dev/docs/data/evolve).
 */
export class SchemaComparison {
  private readonly before: DescribedFields;

  private readonly after: DescribedFields;

  /** What each earlier field is called in the later description. */
  private readonly currentNames: ReadonlyMap<string, string>;

  constructor(before: SchemaDescriptor, after: SchemaDescriptor, { renamed = {} }: DiffOptions = {}) {
    const newNames = new Map(Object.entries(renamed));
    this.before = new DescribedFields(before);
    this.after = new DescribedFields(after);
    this.currentNames = new Map(this.before.names.map((name) => [name, newNames.get(name) ?? name]));
  }

  diff(): Diff {
    const { before, after, currentNames } = this;
    const removed = before.names.filter((name) => !after.get(currentNames.get(name)!));
    const known = new Set(currentNames.values());
    const added = after.names.filter((name) => !known.has(name));

    return {
      changes: [
        ...[...currentNames].flatMap(([oldName, newName]) => this.changesOf(oldName, newName)),
        ...removed.map((field): Change => ({ kind: 'removed', field, from: before.get(field)!, required: before.requires(field) })),
        ...added.map((field): Change => ({ kind: 'added', field, to: after.get(field)!, required: after.requires(field) })),
      ],
      ambiguous: this.renameCandidates(removed, added),
    };
  }

  /** What changed of a field that is in both, none when the later one no longer has it. */
  private changesOf(oldName: string, field: string): Change[] {
    const from = this.before.get(oldName)!;
    const to = this.after.get(field);
    if (!to) return [];
    const [oldTypes, newTypes] = [this.typesOf(from), this.typesOf(to)];
    const [wasRequired, isRequired] = [this.before.requires(oldName), this.after.requires(field)];

    return [
      ...(field === oldName ? [] : [{ kind: 'renamed', from: oldName, to: field, field: to } as const]),
      ...(dequal(oldTypes, newTypes) ? [] : [{ kind: 'retyped', field, from: oldTypes, to: newTypes } as const]),
      ...(dequal(this.boundsOf(from), this.boundsOf(to)) ? [] : [{ kind: 'reshaped', field, from, to } as const]),
      ...(wasRequired === isRequired ? [] : [{ kind: 'required', field, from: wasRequired, to: isRequired } as const]),
      ...this.axisChanges(field, from, to),
    ];
  }

  private axisChanges(field: string, { 'x-fougere': from = {} }: FieldDescriptor, { 'x-fougere': to = {} }: FieldDescriptor): Change[] {
    return Axes.names.filter((axis) => !dequal(from[axis], to[axis]))
      .map((axis) => ({ kind: 'restated', field, axis, from: from[axis], to: to[axis] }) as Change);
  }

  /** A removal and an addition of one shape, the closest in the declaration first. */
  private renameCandidates(removed: readonly string[], added: readonly string[]): RenameCandidate[] {
    const { before, after } = this;
    const distance = (one: RenameCandidate): number => Math.abs(after.names.indexOf(one.added) - before.names.indexOf(one.removed));

    return removed
      .flatMap((oldName) => added
        .filter((newName) => dequal(this.shapeOf(before.get(oldName)!), this.shapeOf(after.get(newName)!)))
        .map((newName) => ({ removed: oldName, added: newName })))
      .sort((one, other) => distance(one) - distance(other));
  }

  private typesOf(descriptor: FieldDescriptor): TypeSet {
    return [...Shapes.typesOf(descriptor)].sort();
  }

  private boundsOf(descriptor: FieldDescriptor): object {
    const { type: _type, ...bounds } = this.shapeOf(descriptor);

    return bounds;
  }

  /** The shape alone: a sentence and an axis are not part of it. */
  private shapeOf({ 'x-fougere': _extension, description: _description, ...shape }: FieldDescriptor): Partial<FieldDescriptor> {
    return shape;
  }
}
