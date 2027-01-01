import ts from '@typescript/typescript6';
import { Conventions } from '@fougere/core';
import type { ProviderEntry } from '@fougere/core/descriptor';
import { TypeReader } from '../type/TypeReader.js';
import type { Modules } from '../program/Modules.js';
import type { TypePrograms } from '../program/TypePrograms.js';

/** The class a file exports by default, as TypeScript reads it and as Node runs it. */
export class ScannedClass {
  readonly checker: ts.TypeChecker;

  readonly types: TypeReader;

  /** `undefined` when the file exports no class TypeScript finds by name. */
  readonly declaration: ts.ClassDeclaration | undefined;

  constructor(
    readonly filePath: string,
    readonly program: ts.Program,
    readonly modules: Modules,
  ) {
    const source = program.getSourceFile(filePath);
    if (!source)
      throw new Error(`TypeScript did not include '${filePath}' in its program.`);
    this.checker = program.getTypeChecker();
    this.types = new TypeReader(program, modules);
    this.declaration = ScannedClass.findDefaultClass(source);
  }

  static in(filePath: string, programs: TypePrograms, modules: Modules): ScannedClass {
    return new ScannedClass(filePath, programs.for(filePath), modules);
  }

  /** The class itself, or a refusal naming the file whose default export is none. */
  async load(): Promise<ProviderEntry['ctor']> {
    const { default: exported } = await this.modules.load(this.filePath);
    if (typeof exported !== 'function' || !exported.prototype) {
      throw new Error(
        `${this.filePath}: the default export is not a class. Export a class, or move plain functions ` +
          `to the frond's \`${Conventions.default.dirs.rules}/\`.`,
      );
    }

    return exported as ProviderEntry['ctor'];
  }

  /** Whether it is `abstract`, which TypeScript erases. */
  isAbstract(): boolean {
    return (
      this.declaration?.modifiers?.some(
        (one) => one.kind === ts.SyntaxKind.AbstractKeyword,
      ) ?? false
    );
  }

  /** The type parameters it is written with, `['T']` of `Cache<T>`, which TypeScript erases. */
  generics(): string[] {
    return this.declaration
      ? ts
          .getEffectiveTypeParameterDeclarations(this.declaration)
          .map((one) => one.name.text)
      : [];
  }

  /** The methods it writes itself, whoever may call them. */
  ownMethods(): ts.MethodDeclaration[] {
    return this.declaration?.members.filter(ts.isMethodDeclaration) ?? [];
  }

  private static findDefaultClass({
    statements,
  }: ts.SourceFile): ts.ClassDeclaration | undefined {
    const classes = statements.filter(ts.isClassDeclaration);
    const after = statements.find(
      (one): one is ts.ExportAssignment =>
        ts.isExportAssignment(one) && !one.isExportEquals,
    )?.expression;
    const exported = classes.find((one) => {
      const kinds = one.modifiers?.map((modifier) => modifier.kind) ?? [];

      return (
        kinds.includes(ts.SyntaxKind.ExportKeyword) &&
        kinds.includes(ts.SyntaxKind.DefaultKeyword)
      );
    });

    return (
      exported ??
      classes.find(
        (one) => after && ts.isIdentifier(after) && one.name?.text === after.text,
      )
    );
  }
}
