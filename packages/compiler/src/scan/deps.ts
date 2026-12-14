import type ts from '@typescript/typescript6';
import { keyOf, type Dependency } from '@fougere/core/descriptor';
import type { SchemaView } from '@fougere/schema';
import { checkedSourceOf, findDefaultClass, getTS, loadTS, projectOf } from './TypeProgram.js';
import { isSchema, TypeReader } from './TypeReader.js';
import { valueNamed } from './valueNamed.js';

/** What the constructor of a file's class asks for — the one it inherits when it writes none. */
export async function asksOf(filePath: string): Promise<Dependency[]> {
  const typescript = await loadTS();
  const { source, checker } = checkedSourceOf(filePath);
  const { program } = projectOf(filePath);
  const reader = new TypeReader(program, checker);
  const cls = findDefaultClass(source);
  if (!cls) return [];

  const own = cls.members.find(typescript.isConstructorDeclaration);
  const asked = own
    ? own.parameters.map((param) => ({ name: param.name.getText(), node: param.type }))
    : inherited(cls, checker, reader);

  return Promise.all(asked.map(async ({ name, node }) => {
    const dependency = node && await dependencyOf(node, reader);
    if (!dependency) {
      throw new Error(`${filePath}: TypeScript cannot follow the import of '${name}: ${node?.getSourceFile() ? node.getText() : 'unknown'}'. `
        + 'Add `"extends": "@fougere/core/tsconfig"` to the project\'s tsconfig.json.');
    }

    return dependency;
  }));
}

interface Asked {
  name: string;
  node: ts.TypeNode | undefined;
}

/** What `new` takes of a class writing no constructor, as TypeScript resolves it through its bases. */
function inherited(cls: ts.ClassDeclaration, checker: ts.TypeChecker, reader: TypeReader): Asked[] {
  const typescript = getTS();
  const symbol = cls.name && checker.getSymbolAtLocation(cls.name);
  const constructed = symbol ? checker.getTypeOfSymbolAtLocation(symbol, cls).getConstructSignatures()[0] : undefined;
  const required = (constructed?.getParameters() ?? []).filter((param) => (param.flags & typescript.SymbolFlags.Optional) === 0);

  return required.flatMap((param) => {
    const type = checker.getTypeOfSymbolAtLocation(param, cls);
    const declared = param.valueDeclaration;
    const rest = declared !== undefined && typescript.isParameter(declared) && declared.dotDotDotToken !== undefined;
    const types = rest && checker.isTupleType(type) ? checker.getTypeArguments(type as ts.TypeReference) : [type];

    return types.map((one) => ({ name: param.name, node: reader.nodeOf(one) }));
  });
}

/** What TypeScript writes for an argument the source left out: `never`, an empty tuple, a bare record. */
function isDefault(node: ts.TypeNode): boolean {
  const typescript = getTS();

  return node.kind === typescript.SyntaxKind.NeverKeyword
    || (typescript.isTupleTypeNode(node) && node.elements.length === 0)
    || (typescript.isTypeReferenceNode(node) && typescript.isIdentifier(node.typeName) && node.typeName.text === 'Record');
}

/** A type with its arguments, an entity among them as its class; nothing when the checker resolves no such name. */
async function dependencyOf(node: ts.TypeNode, reader: TypeReader): Promise<Dependency | undefined> {
  const typescript = getTS();
  if (typescript.isParenthesizedTypeNode(node)) return dependencyOf(node.type, reader);
  if (typescript.isUnionTypeNode(node)) {
    const present = node.types.filter((one) => one.kind !== typescript.SyntaxKind.UndefinedKeyword);

    return present.length === 1 ? dependencyOf(present[0]!, reader) : undefined;
  }
  if (typescript.isTupleTypeNode(node)) {
    const members = await Promise.all(node.elements.map((member) => dependencyOf(typescript.isNamedTupleMember(member) ? member.type : member, reader)));

    return members.every((member) => member !== undefined) ? `[${members.map(keyOf).join(', ')}]` : undefined;
  }
  if (!typescript.isTypeReferenceNode(node)) return node.getSourceFile() ? node.getText() : undefined;

  const symbol = reader.symbolOf(node.typeName);
  const declared = symbol?.declarations?.[0];
  if (!symbol || !declared) return undefined;
  const alias = typescript.isTypeAliasDeclaration(declared) && !declared.typeParameters?.length ? await dependencyOf(declared.type, reader) : undefined;
  if (alias) return alias;

  const name = symbol.name === 'default' ? (declared as { name?: ts.Identifier }).name?.text ?? node.typeName.getText() : symbol.name;
  const args = await Promise.all((node.typeArguments ?? []).filter((one) => !isDefault(one)).map((one) => argumentOf(one, reader)));
  if (args.some((one) => one === undefined)) return undefined;

  return args.length > 0 ? [name, ...args as (SchemaView | Dependency)[]] : name;
}

async function argumentOf(node: ts.TypeNode, reader: TypeReader): Promise<SchemaView | Dependency | undefined> {
  const symbol = getTS().isTypeReferenceNode(node) ? reader.symbolOf(node.typeName) : undefined;
  const value = symbol && symbol.flags & getTS().SymbolFlags.Class ? await valueNamed(symbol) : undefined;

  return isSchema(value) ? value : dependencyOf(node, reader);
}
