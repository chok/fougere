import { Field, type FieldDeclaration } from '../field/Field.js';
import { Axes } from '../axis/Axes.js';
import { dequal } from 'dequal';
import { SchemaError } from '../SchemaError.js';

/**
 * Makes a word that sets a rule on a field.
 * Ex: `const indexed = rule('indexed', () => ({ role: { index: true } }))`, then `indexed(text())`.
 */
export function rule(
  word: string,
  states: (field: Field) => Partial<Field>,
): Rule {
  return (field) => {
    const known = field instanceof Field ? field : new Field(field);

    return known.with(merge(word, known, states(known)));
  };
}

export type Rule = (field: Field<any, any>) => Field<any, any>;

function merge(word: string, field: Field, changes: Partial<FieldDeclaration>): Partial<Field> {
  const merged: Record<string, unknown> = {};
  if ('shape' in changes) merged.shape = changes.shape;

  for (const name of Axes.names as (keyof FieldDeclaration)[]) {
    const members = changes[name];
    if (members === undefined) continue;
    const current = field.axis(name);
    if (typeof members !== 'object' || members === null || typeof current !== 'object' || current === null) {
      merged[name] = members;
      continue;
    }
    for (const [member, value] of Object.entries(members)) {
      const previous = (current as Record<string, unknown>)[member];
      if (previous === undefined || dequal(previous, value)) continue;
      throw new SchemaError(
        `rule: \`${word}\` states ${name}.${member} = ${JSON.stringify(value)}, but the ` +
          `field already states ${JSON.stringify(previous)}. Apply one or the other, not both.`,
      );
    }
    merged[name] = { ...current, ...members };
  }

  return merged as Partial<Field>;
}
