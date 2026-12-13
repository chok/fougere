import type ts from '@typescript/typescript6';
import { getTS } from './TypeProgram.js';

/**
 * Where an answer stops being data, as a path and its type; nothing when it is data.
 * Ex: `{ at: Date }` → `at: Date`.
 *
 * Documented: [handlers](https://fougere.dev/docs/concepts/handler).
 */
export function notData(
  type: ts.Type,
  path: string,
  checker: ts.TypeChecker,
  seen = new Set<ts.Type>(),
): string | undefined {
  const typescript = getTS();
  if (seen.has(type)) return undefined;

  const judged = typescript.TypeFlags.Any | typescript.TypeFlags.Unknown | typescript.TypeFlags.Never
    | typescript.TypeFlags.StringLike | typescript.TypeFlags.NumberLike | typescript.TypeFlags.BooleanLike
    | typescript.TypeFlags.BigIntLike | typescript.TypeFlags.Null | typescript.TypeFlags.Undefined
    | typescript.TypeFlags.Void;
  if (type.flags & judged) return undefined;

  if (type.isUnion() || type.isIntersection()) return firstRefused(type.types, (member) => notData(member, path, checker, seen));

  if (type.getCallSignatures().length > 0) return `${path}: ${checker.typeToString(type)}`;
  if (declaresShape(type)) return undefined;

  seen.add(type);

  const items = itemsOf(type, checker);
  if (items) return firstRefused(items, (item) => notData(item, `${path}[]`, checker, seen));

  return firstRefused(checker.getPropertiesOfType(type), (property) => {
    const held = checker.getTypeOfSymbol(property);
    if (property.escapedName.toString().startsWith('__@') || held.getCallSignatures().length > 0) {
      return `${path}: ${checker.typeToString(type)}`;
    }

    return notData(held, `${path}.${property.name}`, checker, seen);
  });
}

function declaresShape(type: ts.Type): boolean {
  const typescript = getTS();

  return (type.getSymbol()?.declarations ?? []).some((declaration) =>
    typescript.isClassDeclaration(declaration)
    && (declaration.heritageClauses ?? []).some((clause) =>
      /entity\(|\.(pick|omit|partial|extend)\(/.test(clause.getText())));
}

function itemsOf(type: ts.Type, checker: ts.TypeChecker): readonly ts.Type[] | undefined {
  const typescript = getTS();
  if (checker.isArrayType(type) || checker.isTupleType(type)) {
    return checker.getTypeArguments(type as ts.TypeReference);
  }
  const numeric = checker.getIndexTypeOfType(type, typescript.IndexKind.Number);

  return numeric ? [numeric] : undefined;
}

function firstRefused<T>(members: readonly T[], read: (member: T) => string | undefined): string | undefined {
  for (const member of members) {
    const refused = read(member);
    if (refused) return refused;
  }

  return undefined;
}

/** The type an operation hands back, past the promise every dispatch awaits. */
export function answeredBy(signature: ts.Signature | undefined, checker: ts.TypeChecker): ts.Type | undefined {
  if (!signature) return undefined;
  const returned = signature.getReturnType();

  return checker.getAwaitedType(returned) ?? returned;
}
