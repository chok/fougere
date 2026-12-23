import ts from '@typescript/typescript6';
import type { PresenterFieldMeta } from '@fougere/core/descriptor';
import { WrittenOperation, type DeclaredParam } from '@fougere/core/node';
import type { ScannedClass } from '../source/ScannedClass.js';
import { NO_TYPE_ARGUMENTS } from '../type/TypeArguments.js';

/** One computed field of a presenter: a method handed the page and answering one value per row. */
export interface ComputedField {
  meta: PresenterFieldMeta;
  /** Its first parameter, which the page fills. */
  rows: { name: string; type: DeclaredParam; raw: string } | undefined;
}

/** What each public method of a presenter computes. */
export class ComputedFields {
  private static readonly HIDDEN = ts.ModifierFlags.Private | ts.ModifierFlags.Protected | ts.ModifierFlags.Static;

  constructor(private readonly scanned: ScannedClass) {}

  read(): Promise<ComputedField[]> {
    return Promise.all(this.scanned.ownMethods()
      .filter((method) => ts.isIdentifier(method.name) && !(ts.getCombinedModifierFlags(method) & ComputedFields.HIDDEN))
      .map((method) => this.fieldOf(method)));
  }

  private async fieldOf(method: ts.MethodDeclaration): Promise<ComputedField> {
    const { checker, types } = this.scanned;
    const name = method.name.getText();
    const signature = checker.getSignatureFromDeclaration(method);
    const { depth, rowType } = this.rowTypeOf(method.type ?? (signature && types.nodeOf(signature.getReturnType())));
    const output = await types.answer(rowType, NO_TYPE_ARGUMENTS);
    const [rows, ...parameters] = await Promise.all(method.parameters.map(async (param) =>
      ({ name: param.name.getText(), type: await types.param(param, NO_TYPE_ARGUMENTS), raw: param.type?.getText() ?? 'unknown' })));
    const returnType = new WrittenOperation(name, { params: {}, output }).contract().signature!.returnType;

    return {
      rows,
      meta: {
        name,
        returnType: returnType?.name,
        list: depth > 1,
        ...(returnType?.nullable ? { nullable: true } : {}),
        ...(parameters.length > 0 ? { params: Object.fromEntries(parameters.map((param) => [param.name, param.type])) } : {}),
      },
    };
  }

  /** What a field answers for one row, and how many lists deep it sits. */
  private rowTypeOf(node: ts.TypeNode | undefined, depth = 0): { depth: number; rowType: ts.TypeNode | undefined } {
    if (!node) return { depth, rowType: undefined };
    if (ts.isParenthesizedTypeNode(node)) return this.rowTypeOf(node.type, depth);
    if (ts.isArrayTypeNode(node)) return this.rowTypeOf(node.elementType, depth + 1);
    if (ts.isTypeReferenceNode(node) && node.typeArguments?.length === 1) {
      const name = this.scanned.types.symbolOf(node.typeName)?.name;
      if (name === 'Promise') return this.rowTypeOf(node.typeArguments[0], depth);
      if (name === 'Array' || name === 'ReadonlyArray') return this.rowTypeOf(node.typeArguments[0], depth + 1);
    }

    return { depth, rowType: node };
  }
}
