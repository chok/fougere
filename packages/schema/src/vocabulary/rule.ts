import { Field, type Stated, type FieldDeclaration } from '../field/Field.js';

export type Rule<Added> = <F extends Field>(field: F) => F & Stated<Added>;

/**
 * Makes a function that sets a rule on a field.
 * Ex: `const indexed = rule('indexed', () => ({ role: { index: true } }))`, then `indexed(text())`.
 */
export function rule<const Added extends Partial<FieldDeclaration>>(
  name: string,
  changesOf: (field: Field) => Added,
): Rule<Added> {
  return (declared) => {
    const field = declared instanceof Field ? declared : new Field(declared);

    return field.withRule(name, changesOf(field)) as typeof declared & Stated<Added>;
  };
}
