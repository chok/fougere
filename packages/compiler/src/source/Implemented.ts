import ts from '@typescript/typescript6';
import { Key } from '@fougere/core/descriptor';
import type { ScannedClass } from './ScannedClass.js';

/** One type a class says it implements. */
export class Implemented {
  private constructor(
    /** Its container key, ex: `Rest<NoteHandler>`. */
    readonly key: string,
    readonly isClass: boolean,
    /** Written `implements Partial<X>`: what it leaves out is X's, handed over to `inner`. */
    readonly isPartial: boolean,
  ) {}

  static by({ declaration, types }: ScannedClass): Implemented[] {
    const clauses = declaration?.heritageClauses?.filter((clause) => clause.token === ts.SyntaxKind.ImplementsKeyword) ?? [];

    return clauses.flatMap((clause) => clause.types).flatMap(({ expression, typeArguments }) => {
      if (!ts.isIdentifier(expression)) return [];
      const inside = expression.text === 'Partial' ? Implemented.referenceIn(typeArguments) : undefined;
      const [name, args] = inside ? [inside.typeName, inside.typeArguments] : [expression, typeArguments];
      const subject = args?.length === 1 ? Implemented.referenceIn(args)?.typeName.text : undefined;
      const isClass = types.symbolOf(name)?.declarations?.some(ts.isClassDeclaration) ?? false;

      return [new Implemented(subject ? Key.of(name.text, subject) : name.text, isClass, expression.text === 'Partial')];
    });
  }

  /** The first of these arguments, when it is a type written by name. */
  private static referenceIn(args: readonly ts.TypeNode[] | undefined): (ts.TypeReferenceNode & { typeName: ts.Identifier }) | undefined {
    const [first] = args ?? [];

    return first && ts.isTypeReferenceNode(first) && ts.isIdentifier(first.typeName) ? first as ts.TypeReferenceNode & { typeName: ts.Identifier } : undefined;
  }
}
