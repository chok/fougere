import ts from '@typescript/typescript6';
import type { PresenterFieldMeta } from '@fougere/core/descriptor';
import type { DeclaredParam } from '@fougere/core/node';
import { Heritage } from '../source/Heritage.js';
import type { ScannedClass } from '../source/ScannedClass.js';
import { NO_TYPE_ARGUMENTS, type TypeArguments } from '../type/TypeArguments.js';
import { MethodReturnType } from './MethodReturnType.js';
import { OperationSource } from './OperationSource.js';

/** One computed field of a presenter: a method handed the page and answering one value per row. */
export interface ComputedField {
  meta: PresenterFieldMeta;
  /** Its first parameter, which the page fills. */
  rows: { name: string; type: DeclaredParam; raw: string } | undefined;
  /** The entities with a field no caller may see that it answers, where its type could not be read. */
  hiding: readonly string[];
}

interface PresenterMethod {
  declaration: ts.MethodDeclaration;
  /** What stands for the generics of the class writing it. */
  typeArguments: TypeArguments;
}

/** What each method of a presenter computes, those of the classes above it included; a private one is named, and no more. */
export class ComputedFields {
  private static readonly PRIVATE = ts.ModifierFlags.Private | ts.ModifierFlags.Protected;

  constructor(private readonly scanned: ScannedClass) {}

  async read(): Promise<{ computed: ComputedField[]; privateNames: string[] }> {
    const methods = this.methods();
    const isPrivate = ({ declaration }: PresenterMethod) =>
      Boolean(ts.getCombinedModifierFlags(declaration) & ComputedFields.PRIVATE);

    return {
      computed: await Promise.all(
        methods
          .filter((method) => !isPrivate(method))
          .map((method) => this.fieldOf(method)),
      ),
      privateNames: methods
        .filter(isPrivate)
        .map(({ declaration }) => declaration.name.getText()),
    };
  }

  private methods(): PresenterMethod[] {
    const { declaration } = this.scanned;
    const methods = new Map<string, PresenterMethod>();
    let current = declaration && { declaration, typeArguments: NO_TYPE_ARGUMENTS };
    while (current) {
      const { typeArguments } = current;
      for (const member of current.declaration.members.filter(ts.isMethodDeclaration)) {
        const isStatic = Boolean(
          ts.getCombinedModifierFlags(member) & ts.ModifierFlags.Static,
        );
        if (ts.isIdentifier(member.name) && !isStatic && !methods.has(member.name.text))
          methods.set(member.name.text, { declaration: member, typeArguments });
      }
      current = new Heritage(this.scanned).parentOf(current);
    }

    return [...methods.values()];
  }

  private async fieldOf({
    declaration: method,
    typeArguments,
  }: PresenterMethod): Promise<ComputedField> {
    const { types } = this.scanned;
    const name = method.name.getText();
    const output = await types.answer(this.rowType(method), typeArguments);
    const [rows, ...parameters] = await Promise.all(
      method.parameters.map(async (param) => ({
        name: param.name.getText(),
        type: await types.param(param, typeArguments),
        raw: param.type?.getText() ?? 'unknown',
      })),
    );
    const isUnread =
      OperationSource.rawText(OperationSource.itemTypeOf(output)) !== undefined;

    return {
      rows,
      hiding: isUnread
        ? ((await MethodReturnType.in(
            method,
            this.scanned,
          )?.entitiesWithHiddenFields()) ?? [])
        : [],
      meta: {
        name,
        ...(output === undefined ? {} : { output }),
        ...(parameters.length > 0
          ? {
              params: Object.fromEntries(
                parameters.map((param) => [param.name, param.type]),
              ),
            }
          : {}),
      },
    };
  }

  /** What a field answers for one row: an item of the page it returns. */
  private rowType(method: ts.MethodDeclaration): ts.TypeNode | undefined {
    const { checker, types } = this.scanned;
    const signature = checker.getSignatureFromDeclaration(method);

    return this.itemOf(
      method.type ?? (signature && types.nodeOf(signature.getReturnType())),
    );
  }

  private itemOf(node: ts.TypeNode | undefined): ts.TypeNode | undefined {
    if (!node) return undefined;
    if (ts.isParenthesizedTypeNode(node) || ts.isTypeOperatorNode(node))
      return this.itemOf(node.type);
    if (ts.isArrayTypeNode(node)) return node.elementType;
    if (ts.isTypeReferenceNode(node) && node.typeArguments?.length === 1) {
      const name = this.scanned.types.symbolOf(node.typeName)?.name;
      if (name === 'Promise') return this.itemOf(node.typeArguments[0]);
      if (name === 'Array' || name === 'ReadonlyArray') return node.typeArguments[0];
    }

    return node;
  }
}
