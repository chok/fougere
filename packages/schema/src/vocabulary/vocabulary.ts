import { Field, type FieldDeclaration } from '../field/Field.js';
import { Axes } from '../axis/Axes.js';
import { dequal } from 'dequal';
import { SchemaError } from '../SchemaError.js';

/**
 * Builds a `rule/` word.
 * Ex: `vocabulary('indexed', () => ({ role: { index: true } }))`.
 */
export function vocabulary(
  word: string,
  states: (field: Field) => Partial<Field>,
): FieldWord {
  return (field) => {
    const declared = field instanceof Field ? field : new Field(field);

    return declared.with(merge(word, declared, states(declared)));
  };
}

export type FieldWord = (field: Field<any, any>) => Field<any, any>;

function merge(word: string, field: Field, changes: Partial<FieldDeclaration>): Partial<Field> {
  const merged: Record<string, unknown> = {};
  if ('shape' in changes) merged.shape = changes.shape;

  for (const name of Axes.names as (keyof FieldDeclaration)[]) {
    const members = changes[name];
    if (members === undefined) continue;
    const already = field.axis(name);
    if (typeof members !== 'object' || members === null || typeof already !== 'object' || already === null) {
      merged[name] = members;
      continue;
    }
    for (const [member, value] of Object.entries(members)) {
      const previous = (already as Record<string, unknown>)[member];
      if (previous === undefined || dequal(previous, value)) continue;
      throw new SchemaError(
        `vocabulary: \`${word}\` states ${name}.${member} = ${JSON.stringify(value)}, but the ` +
          `field already states ${JSON.stringify(previous)}. Apply one or the other, not both.`,
      );
    }
    merged[name] = { ...already, ...members };
  }

  return merged as Partial<Field>;
}
