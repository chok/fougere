import type ts from '@typescript/typescript6';
import { subjectKeyOf, type Extended } from '@fougere/core/descriptor';
import { isClass } from './heritage.js';
import { checkedSourceOf, findDefaultClass, getTS, loadTS, projectOf } from './TypeProgram.js';
import { TypeReader } from './TypeReader.js';
import { valueNamed } from './valueNamed.js';

/** What a constructor asks for. */
interface Asking {
  /** The container keys, each the type as it is written. */
  deps: string[];
  /** The classes those types name between their brackets, `PostCard` of `Repository<PostCard>`. */
  named: Extended[number][];
}

/** What the constructor of a file's class asks for — the one it inherits when it writes none. */
export async function depsOf(filePath: string): Promise<Asking> {
  const typescript = await loadTS();
  const { source, checker } = checkedSourceOf(filePath);
  const { program } = projectOf(filePath);
  const reader = new TypeReader(program, checker);
  const cls = findDefaultClass(source);
  if (!cls) return { deps: [], named: [] };

  const own = cls.members.find(typescript.isConstructorDeclaration);
  const asked = own
    ? own.parameters.map((param) => ({ name: param.name.getText(), node: param.type }))
    : inherited(cls, checker, reader);

  const symbols = new Set<ts.Symbol>();
  const deps = asked.map(({ name, node }) => {
    const key = node && keyOf(node, reader, symbols);
    if (!key) {
      throw new Error(`${filePath}: TypeScript cannot follow the import of '${name}: ${node?.getSourceFile() ? node.getText() : 'unknown'}'. `
        + 'Add `"extends": "@fougere/core/tsconfig"` to the project\'s tsconfig.json.');
    }

    return key;
  });

  return { deps, named: (await Promise.all([...symbols].map(valueNamed))).filter(isClass) };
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

/** The key a type is in the container, its arguments named; nothing when the checker resolves no such name. */
function keyOf(node: ts.TypeNode, reader: TypeReader, named: Set<ts.Symbol>): string | undefined {
  const typescript = getTS();
  if (typescript.isParenthesizedTypeNode(node)) return keyOf(node.type, reader, named);
  if (typescript.isUnionTypeNode(node)) {
    const present = node.types.filter((one) => one.kind !== typescript.SyntaxKind.UndefinedKeyword);

    return present.length === 1 ? keyOf(present[0]!, reader, named) : undefined;
  }
  if (typescript.isTupleTypeNode(node)) {
    const members = node.elements.map((member) => keyOf(typescript.isNamedTupleMember(member) ? member.type : member, reader, named));

    return members.every((member) => member !== undefined) ? `[${members.join(', ')}]` : undefined;
  }
  if (!typescript.isTypeReferenceNode(node)) return node.getSourceFile() ? node.getText() : undefined;

  const symbol = reader.symbolOf(node.typeName);
  const declared = symbol?.declarations?.[0];
  if (!symbol || !declared) return undefined;
  const alias = typescript.isTypeAliasDeclaration(declared) && !declared.typeParameters?.length ? keyOf(declared.type, reader, named) : undefined;
  if (alias) return alias;

  const name = symbol.name === 'default' ? (declared as { name?: ts.Identifier }).name?.text ?? node.typeName.getText() : symbol.name;
  const stated = (node.typeArguments ?? []).filter((argument) => !isDefault(argument));
  const subjects = stated.map((argument) => keyOf(argument, reader, named));
  for (const argument of stated.filter(typescript.isTypeReferenceNode)) {
    const subject = reader.symbolOf(argument.typeName);
    if (subject && subject.flags & typescript.SymbolFlags.Class) named.add(subject);
  }
  if (subjects.some((subject) => subject === undefined)) return undefined;

  return subjects.length > 0 ? subjectKeyOf(name, ...subjects as string[]) : name;
}
