import { Field, type FieldDeclaration } from '../field/Field.js';

export type Rule<Changes> = <F extends Field>(field: F) => F & Changes;

/** Ex: `const indexed = rule('indexed', () => ({ role: { index: true } }))`, then `indexed(text())`. */
export function rule<const Changes extends Partial<FieldDeclaration>>(
  name: string,
  changesOf: (field: Field) => Changes,
): Rule<Changes> {
  return (declared) => {
    const field =
      declared instanceof Field ? declared : (new Field(declared) as typeof declared);

    return field.withRule(name, changesOf(field));
  };
}
