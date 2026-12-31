import { Field, type FieldDeclaration } from '../field/Field.js';

export type Rule = (field: Field<any, any>) => Field<any, any>;

/**
 * Makes a function that sets a rule on a field.
 * Ex: `const indexed = rule('indexed', () => ({ role: { index: true } }))`, then `indexed(text())`.
 */
export function rule(name: string, changesOf: (field: Field) => Partial<FieldDeclaration>): Rule {
  return (declared) => {
    const field = declared instanceof Field ? declared : new Field(declared);

    return field.withRule(name, changesOf(field));
  };
}
