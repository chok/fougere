import type ts from '@typescript/typescript6';
import { Boundary } from '@fougere/schema';
import { getTS } from './TypeProgram.js';
import { isSchema, type TypeReader } from './TypeReader.js';
import { valueNamed } from './valueNamed.js';

/**
 * The entities an answer holds that keep a field from the caller, by name.
 * Ex: `Map<string, User> | { user: User }`, where `User.password` is `writeOnly`.
 */
export async function hiddenIn(answer: ts.Type, checker: ts.TypeChecker, reader: TypeReader): Promise<string[]> {
  const { SymbolFlags, TypeFlags } = getTS();
  const classes = new Set<ts.Symbol>();
  const seen = new Set<ts.Type>();
  const collect = (type: ts.Type): void => {
    if (seen.has(type) || !(type.flags & (TypeFlags.Object | TypeFlags.UnionOrIntersection))) return;
    seen.add(type);
    const symbol = type.getSymbol();
    if (type.isUnionOrIntersection()) type.types.forEach(collect);
    else if (symbol && symbol.flags & SymbolFlags.Class) classes.add(symbol);
    else {
      checker.getTypeArguments(type as ts.TypeReference).forEach(collect);
      if (!symbol || !reader.isTypeScripts(symbol)) checker.getPropertiesOfType(type).forEach((property) => collect(checker.getTypeOfSymbol(property)));
    }
  };
  collect(answer);
  const values = await Promise.all([...classes].map(valueNamed));

  return values.flatMap((value) =>
    (isSchema(value) && Object.values(value.getFields()).some((field) => Boundary.of(field).writeOnly()) ? [value.name] : []));
}
