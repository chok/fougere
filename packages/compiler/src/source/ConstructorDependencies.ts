import ts from '@typescript/typescript6';
import { Key, type Dependency } from '@fougere/core/descriptor';
import type { SchemaView } from '@fougere/schema';
import { isSchema } from '../type/isSchema.js';
import type { ScannedClass } from './ScannedClass.js';

interface Parameter {
  name: string;
  node: ts.TypeNode | undefined;
}

/** What the constructor of a class asks for — the one it inherits when it writes none. */
export class ConstructorDependencies {
  constructor(private readonly scanned: ScannedClass) {}

  read(): Promise<Dependency[]> {
    const { declaration, filePath } = this.scanned;
    if (!declaration) return Promise.resolve([]);
    const own = declaration.members
      .find(ts.isConstructorDeclaration)
      ?.parameters.map((param) => ({ name: param.name.getText(), node: param.type }));

    return Promise.all(
      (own ?? this.inheritedParameters(declaration)).map(async ({ name, node }) => {
        const dependency = node && (await this.dependencyOf(node));
        if (dependency) return dependency;

        throw new Error(
          `${filePath}: TypeScript cannot follow the import of '${name}: ${node?.getSourceFile() ? node.getText() : 'unknown'}'. ` +
            'Add `"extends": "@fougere/core/tsconfig"` to the project\'s tsconfig.json.',
        );
      }),
    );
  }

  /** What `new` takes of a class writing no constructor, as TypeScript resolves it through its bases. */
  private inheritedParameters(declaration: ts.ClassDeclaration): Parameter[] {
    const { checker, types } = this.scanned;
    const symbol = declaration.name && checker.getSymbolAtLocation(declaration.name);
    const signature =
      symbol &&
      checker.getTypeOfSymbolAtLocation(symbol, declaration).getConstructSignatures()[0];
    const requiredParameters = (signature?.getParameters() ?? []).filter(
      (param) => !(param.flags & ts.SymbolFlags.Optional),
    );

    return requiredParameters.flatMap((param) => {
      const type = checker.getTypeOfSymbolAtLocation(param, declaration);
      const parameter = param.valueDeclaration;
      const isRest =
        parameter !== undefined &&
        ts.isParameter(parameter) &&
        parameter.dotDotDotToken !== undefined;
      const parameterTypes =
        isRest && checker.isTupleType(type)
          ? checker.getTypeArguments(type as ts.TypeReference)
          : [type];

      return parameterTypes.map((one) => ({ name: param.name, node: types.nodeOf(one) }));
    });
  }

  /** A type with its arguments, an entity among them as its class; nothing when TypeScript resolves no such name. */
  private async dependencyOf(node: ts.TypeNode): Promise<Dependency | undefined> {
    if (ts.isParenthesizedTypeNode(node)) return this.dependencyOf(node.type);
    if (ts.isUnionTypeNode(node)) {
      const [only, ...others] = node.types.filter(
        (one) => one.kind !== ts.SyntaxKind.UndefinedKeyword,
      );

      return only && others.length === 0 ? this.dependencyOf(only) : undefined;
    }
    if (ts.isTupleTypeNode(node)) {
      const members = await Promise.all(
        node.elements.map((one) =>
          this.dependencyOf(ts.isNamedTupleMember(one) ? one.type : one),
        ),
      );

      return members.every((member) => member !== undefined)
        ? `[${members.map((member) => Key.fromDependency(member)).join(', ')}]`
        : undefined;
    }
    if (!ts.isTypeReferenceNode(node))
      return node.getSourceFile() ? node.getText() : undefined;

    return this.referenceOf(node);
  }

  private async referenceOf({
    typeName,
    typeArguments = [] as unknown as ts.NodeArray<ts.TypeNode>,
  }: ts.TypeReferenceNode): Promise<Dependency | undefined> {
    const symbol = this.scanned.types.symbolOf(typeName);
    const declaration = symbol?.declarations?.[0];
    if (!symbol || !declaration) return undefined;
    const alias =
      ts.isTypeAliasDeclaration(declaration) && !declaration.typeParameters?.length
        ? await this.dependencyOf(declaration.type)
        : undefined;
    if (alias) return alias;

    const name =
      symbol.name === 'default'
        ? ((declaration as { name?: ts.Identifier }).name?.text ?? typeName.getText())
        : symbol.name;
    const args = await Promise.all(
      typeArguments
        .filter((one) => !this.isDefault(one))
        .map((one) => this.argumentOf(one)),
    );
    if (args.some((one) => one === undefined)) return undefined;

    return args.length > 0 ? [name, ...(args as (SchemaView | Dependency)[])] : name;
  }

  private async argumentOf(
    node: ts.TypeNode,
  ): Promise<SchemaView | Dependency | undefined> {
    const symbol = ts.isTypeReferenceNode(node)
      ? this.scanned.types.symbolOf(node.typeName)
      : undefined;
    const value =
      symbol && symbol.flags & ts.SymbolFlags.Class
        ? await this.scanned.modules.valueOf(symbol)
        : undefined;

    return isSchema(value) ? value : this.dependencyOf(node);
  }

  /** What TypeScript writes for an argument the source left out: `never`, an empty tuple, a bare record. */
  private isDefault(node: ts.TypeNode): boolean {
    return (
      node.kind === ts.SyntaxKind.NeverKeyword ||
      (ts.isTupleTypeNode(node) && node.elements.length === 0) ||
      (ts.isTypeReferenceNode(node) &&
        ts.isIdentifier(node.typeName) &&
        node.typeName.text === 'Record')
    );
  }
}
