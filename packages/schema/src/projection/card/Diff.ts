import { dequal } from 'dequal';
import { Axes } from '../../axis/Axes.js';
import { Shapes } from '../../axis/shape/Shape.js';
import type { FieldDescriptor } from './FieldDescriptor.js';
import type { FieldExtension } from './FieldExtension.js';

import type { SchemaDescriptor } from './SchemaDescriptor.js';
import type { Change } from './Change.js';
import type { TypeSet } from './TypeSet.js';
import type { RenameCandidate } from './RenameCandidate.js';
import type { DiffOptions } from './DiffOptions.js';

export interface Diff {
  changes: Change[];
  /** Questions the comparison refuses to decide without an explicit rename declaration. */
  ambiguous: RenameCandidate[];
}

/**
 * What changed between two descriptions of the same entity.
 * Ex: `compare(v1, v2, { renamed: { body: 'content' } })`.
 *
 * Documented: [how a schema moves](https://fougere.dev/docs/data/evolve).
 */
export function compare(
  was: SchemaDescriptor,
  is: SchemaDescriptor,
  options: DiffOptions = {},
): Diff {
  const renamed = options.renamed ?? {};
  const before = was.properties ?? {};
  const after = is.properties ?? {};
  const wasRequired = new Set(was.required ?? []);
  const isRequired = new Set(is.required ?? []);

  const nameNow = (field: string): string => (Object.hasOwn(renamed, field) ? renamed[field]! : field);
  const changed: Change[] = [];
  const removed: string[] = [];
  for (const [field, descriptor] of Object.entries(before)) {
    const now = nameNow(field);
    const target = Object.hasOwn(after, now) ? after[now] : undefined;
    if (target === undefined) {
      removed.push(field);
      continue;
    }
    changed.push(...movedIn(field, now, descriptor, target, wasRequired.has(field), isRequired.has(now)));
  }

  const kept = new Set(Object.keys(before).map(nameNow));
  const added = Object.keys(after).filter((field) => !kept.has(field));

  return {
    changes: [
      ...changed,
      ...removed.map((field): Change => ({
        kind: 'removed', field, from: before[field]!, required: wasRequired.has(field),
      })),
      ...added.map((field): Change => ({
        kind: 'added', field, to: after[field]!, required: isRequired.has(field),
      })),
    ],
    ambiguous: candidates(removed, added, before, after),
  };
}

function movedIn(
  field: string,
  now: string,
  before: FieldDescriptor,
  after: FieldDescriptor,
  was: boolean,
  is: boolean,
): Change[] {
  const changes: Change[] = [];
  if (now !== field) changes.push({ kind: 'renamed', from: field, to: now, field: after });

  const wasType = typesOf(before);
  const isType = typesOf(after);
  if (!dequal(wasType, isType)) changes.push({ kind: 'retyped', field: now, from: wasType, to: isType });
  if (!dequal(boundsOf(before), boundsOf(after))) {
    changes.push({ kind: 'reshaped', field: now, from: before, to: after });
  }

  if (was !== is) changes.push({ kind: 'required', field: now, from: was, to: is });
  changes.push(...restated(now, before['x-fougere'], after['x-fougere']));

  return changes;
}

function restated(
  field: string,
  before: FieldExtension | undefined,
  after: FieldExtension | undefined,
): Change[] {
  return Axes.names.filter((axis) => !dequal(before?.[axis], after?.[axis])).map(
    (axis) =>
      ({
        kind: 'restated',
        field,
        axis,
        from: before?.[axis],
        to: after?.[axis],
      }) as Change,
  );
}

function shapeOf(descriptor: FieldDescriptor): Record<string, unknown> {
  const { 'x-fougere': _extension, description: _description, ...shape } = descriptor;

  return shape as Record<string, unknown>;
}

function typesOf(descriptor: FieldDescriptor): TypeSet {
  return [...Shapes.typesOf(descriptor)].sort();
}

function boundsOf(descriptor: FieldDescriptor): Record<string, unknown> {
  const { type: _type, ...rest } = shapeOf(descriptor);

  return rest;
}

function candidates(
  removed: string[],
  added: string[],
  before: Record<string, FieldDescriptor>,
  after: Record<string, FieldDescriptor>,
): RenameCandidate[] {
  const found: RenameCandidate[] = [];
  for (const gone of removed) {
    for (const appeared of added) {
      if (dequal(shapeOf(before[gone]!), shapeOf(after[appeared]!)))
        found.push({ removed: gone, added: appeared });
    }
  }
  const was = Object.keys(before);
  const now = Object.keys(after);
  const apart = ({ removed: gone, added: appeared }: RenameCandidate): number =>
    Math.abs(now.indexOf(appeared) - was.indexOf(gone));

  return found.sort((a, b) => apart(a) - apart(b));
}
