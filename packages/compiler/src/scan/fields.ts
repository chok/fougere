/** The computed fields of a presenter, each a method handed the page and answering one value per row. */
import type { PresenterFieldMeta } from '@fougere/core/descriptor';
import { WrittenOperation, type DeclaredParam } from '@fougere/core/node';
import type ts from '@typescript/typescript6';
import { checkedSourceOf, findDefaultClass, getTS, loadTS, projectOf } from './TypeProgram.js';
import { TypeReader, UNBOUND } from './TypeReader.js';

export interface ComputedField {
  meta: PresenterFieldMeta;
  /** Its first parameter, which the page fills. */
  rows: { name: string; type: DeclaredParam; raw: string } | undefined;
}

export async function readFields(filePath: string): Promise<ComputedField[]> {
  const typescript = await loadTS();
  const { source, checker } = checkedSourceOf(filePath);
  const reader = new TypeReader(projectOf(filePath).program, checker);
  const hidden = typescript.ModifierFlags.Private | typescript.ModifierFlags.Protected | typescript.ModifierFlags.Static;
  const members: readonly ts.ClassElement[] = findDefaultClass(source)?.members ?? [];
  const methods = members.filter(typescript.isMethodDeclaration)
    .filter((member) => typescript.isIdentifier(member.name) && !(typescript.getCombinedModifierFlags(member) & hidden));

  return Promise.all(methods.map(async (method) => {
    const name = method.name.getText();
    const signature = checker.getSignatureFromDeclaration(method);
    const { depth, each } = perRow(method.type ?? (signature && reader.nodeOf(signature.getReturnType())), reader);
    const output = await reader.answer(each, UNBOUND);
    const params = await Promise.all(method.parameters.map(async (param) => [param.name.getText(), await reader.param(param, UNBOUND)] as const));
    const [rows, ...others] = params;
    const answered = new WrittenOperation(name, { params: {}, output }).contract().signature!.returnType;

    return {
      rows: rows && { name: rows[0], type: rows[1], raw: method.parameters[0]!.type?.getText() ?? 'unknown' },
      meta: { name, returnType: answered?.name, list: depth > 1, ...(answered?.nullable ? { nullable: true } : {}), ...(others.length > 0 ? { params: Object.fromEntries(others) } : {}) },
    };
  }));
}

/** What a field answers for one row, and how many lists deep it sits. */
function perRow(node: ts.TypeNode | undefined, reader: TypeReader, depth = 0): { depth: number; each: ts.TypeNode | undefined } {
  const typescript = getTS();
  if (!node) return { depth, each: undefined };
  if (typescript.isParenthesizedTypeNode(node)) return perRow(node.type, reader, depth);
  if (typescript.isArrayTypeNode(node)) return perRow(node.elementType, reader, depth + 1);
  if (typescript.isTypeReferenceNode(node) && node.typeArguments?.length === 1) {
    const name = reader.symbolOf(node.typeName)?.name;
    if (name === 'Promise') return perRow(node.typeArguments[0], reader, depth);
    if (name === 'Array' || name === 'ReadonlyArray') return perRow(node.typeArguments[0], reader, depth + 1);
  }

  return { depth, each: node };
}
