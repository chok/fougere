import ts from '@typescript/typescript6';
import { Boundary } from '@fougere/schema';
import type { ScannedClass } from '../source/ScannedClass.js';
import { isSchema } from '../type/isSchema.js';

/** What a method hands back, past the promise every dispatch awaits, as TypeScript resolves it. */
export class AnsweredType {
  /** What JSON carries as it is, or carries nothing of. */
  private static readonly DATA = ts.TypeFlags.Any | ts.TypeFlags.Unknown | ts.TypeFlags.Never
    | ts.TypeFlags.StringLike | ts.TypeFlags.NumberLike | ts.TypeFlags.BooleanLike
    | ts.TypeFlags.BigIntLike | ts.TypeFlags.Null | ts.TypeFlags.Undefined | ts.TypeFlags.Void;

  private constructor(private readonly type: ts.Type, private readonly scanned: ScannedClass) {}

  static of(method: ts.SignatureDeclaration, scanned: ScannedClass): AnsweredType | undefined {
    const returned = scanned.checker.getSignatureFromDeclaration(method)?.getReturnType();

    return returned && new AnsweredType(scanned.checker.getAwaitedType(returned) ?? returned, scanned);
  }

  /**
   * Where it stops being data, as a path and its type; nothing when it is data.
   * Ex: `{ at: Date }` → `at: Date`.
   *
   * Documented: [handlers](https://fougere.dev/docs/concepts/handler).
   */
  notData(path: string): string | undefined {
    return this.refusedIn(this.type, path, new Set());
  }

  /**
   * The entities it holds that keep a field from the caller, by name.
   * Ex: `Map<string, User> | { user: User }`, where `User.password` is `writeOnly`.
   */
  async hiding(): Promise<string[]> {
    const classes = new Set<ts.Symbol>();
    this.collectClasses(this.type, classes, new Set());
    const values = await Promise.all([...classes].map((symbol) => this.scanned.modules.valueOf(symbol)));

    return values.filter(isSchema)
      .filter((schema) => Object.values(schema.getFields()).some((field) => Boundary.of(field).writeOnly()))
      .map((schema) => schema.name!);
  }

  private refusedIn(type: ts.Type, path: string, seen: Set<ts.Type>): string | undefined {
    const { checker } = this.scanned;
    if (seen.has(type) || type.flags & AnsweredType.DATA) return undefined;
    if (type.isUnionOrIntersection()) return this.first(type.types, (member) => this.refusedIn(member, path, seen));
    if (type.getCallSignatures().length > 0) return `${path}: ${checker.typeToString(type)}`;
    if (this.declaresShape(type)) return undefined;

    seen.add(type);
    const items = this.itemsOf(type);
    if (items) return this.first(items, (item) => this.refusedIn(item, `${path}[]`, seen));

    return this.first(checker.getPropertiesOfType(type), (property) => {
      const held = checker.getTypeOfSymbol(property);
      const isBehaviour = property.escapedName.toString().startsWith('__@') || held.getCallSignatures().length > 0;

      return isBehaviour ? `${path}: ${checker.typeToString(type)}` : this.refusedIn(held, `${path}.${property.name}`, seen);
    });
  }

  private collectClasses(type: ts.Type, classes: Set<ts.Symbol>, seen: Set<ts.Type>): void {
    const { checker, types } = this.scanned;
    if (seen.has(type) || !(type.flags & (ts.TypeFlags.Object | ts.TypeFlags.UnionOrIntersection))) return;
    seen.add(type);
    const symbol = type.getSymbol();
    const inside: readonly ts.Type[] = type.isUnionOrIntersection()
      ? type.types
      : [
        ...checker.getTypeArguments(type as ts.TypeReference),
        ...(symbol && types.isTypeScripts(symbol) ? [] : checker.getPropertiesOfType(type).map((property) => checker.getTypeOfSymbol(property))),
      ];
    if (!type.isUnionOrIntersection() && symbol && symbol.flags & ts.SymbolFlags.Class) classes.add(symbol);
    else for (const one of inside) this.collectClasses(one, classes, seen);
  }

  /** An entity or a view, whose methods are not what travels. */
  private declaresShape(type: ts.Type): boolean {
    return (type.getSymbol()?.declarations ?? []).some((declaration) => ts.isClassDeclaration(declaration)
      && (declaration.heritageClauses ?? []).some((clause) => /entity\(|\.(pick|omit|partial|extend)\(/.test(clause.getText())));
  }

  private itemsOf(type: ts.Type): readonly ts.Type[] | undefined {
    const { checker } = this.scanned;
    if (checker.isArrayType(type) || checker.isTupleType(type)) return checker.getTypeArguments(type as ts.TypeReference);
    const numeric = checker.getIndexTypeOfType(type, ts.IndexKind.Number);

    return numeric && [numeric];
  }

  private first<Member>(members: readonly Member[], read: (member: Member) => string | undefined): string | undefined {
    for (const member of members) {
      const refused = read(member);
      if (refused) return refused;
    }

    return undefined;
  }
}
