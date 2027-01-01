import ts from '@typescript/typescript6';
import type { PresenterFieldMeta } from '@fougere/core/descriptor';
import type { DeclaredParam } from '@fougere/core/node';
import type { ScannedClass } from '../source/ScannedClass.js';
import { NO_TYPE_ARGUMENTS } from '../type/TypeArguments.js';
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
    const { types } = this.scanned;
    const name = method.name.getText();
    const output = await types.answer(this.rowType(method), NO_TYPE_ARGUMENTS);
    const [rows, ...parameters] = await Promise.all(method.parameters.map(async (param) =>
      ({ name: param.name.getText(), type: await types.param(param, NO_TYPE_ARGUMENTS), raw: param.type?.getText() ?? 'unknown' })));
    const isUnread = OperationSource.rawText(OperationSource.itemTypeOf(output)) !== undefined;

    return {
      rows,
      hiding: isUnread ? await MethodReturnType.in(method, this.scanned)?.entitiesWithHiddenFields() ?? [] : [],
      meta: {
        name,
        ...(output === undefined ? {} : { output }),
        ...(parameters.length > 0 ? { params: Object.fromEntries(parameters.map((param) => [param.name, param.type])) } : {}),
      },
    };
  }

  /** What a field answers for one row: an item of the page it returns. */
  private rowType(method: ts.MethodDeclaration): ts.TypeNode | undefined {
    const { checker, types } = this.scanned;
    const signature = checker.getSignatureFromDeclaration(method);

    return this.itemOf(method.type ?? (signature && types.nodeOf(signature.getReturnType())));
  }

  private itemOf(node: ts.TypeNode | undefined): ts.TypeNode | undefined {
    if (!node) return undefined;
    if (ts.isParenthesizedTypeNode(node) || ts.isTypeOperatorNode(node)) return this.itemOf(node.type);
    if (ts.isArrayTypeNode(node)) return node.elementType;
    if (ts.isTypeReferenceNode(node) && node.typeArguments?.length === 1) {
      const name = this.scanned.types.symbolOf(node.typeName)?.name;
      if (name === 'Promise') return this.itemOf(node.typeArguments[0]);
      if (name === 'Array' || name === 'ReadonlyArray') return node.typeArguments[0];
    }

    return node;
  }
}
