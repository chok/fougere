import ts from '@typescript/typescript6';
import type { DeclaredOperation, DeclaredOutput } from '@fougere/core/node';
import type { ScannedClass } from '../source/ScannedClass.js';
import { MethodReturnType } from './MethodReturnType.js';
import type { TypeArguments } from '../type/TypeArguments.js';
import { OperationSource } from './OperationSource.js';

/** One public method of a handler: where its types are written, and what stands for the generics of the class declaring it. */
export class HandlerMethod {
  constructor(
    readonly name: string,
    readonly declaration: ts.SignatureDeclaration,
    private readonly typeArguments: TypeArguments,
    private readonly scanned: ScannedClass,
  ) {}

  /** What it hands back, as TypeScript resolves it. */
  returnType(): MethodReturnType | undefined {
    return MethodReturnType.in(this.declaration, this.scanned);
  }

  /** Its signature, copied as the values an author writes. */
  async read(): Promise<DeclaredOperation> {
    const {
      declaration,
      typeArguments,
      scanned: { types },
    } = this;
    const params = await Promise.all(
      declaration.parameters.map(
        async (param, index) =>
          [this.nameOf(param, index), await types.param(param, typeArguments)] as const,
      ),
    );
    const output = await types.answer(this.returnTypeNode(), typeArguments);
    const description = this.firstDocSentence();

    return {
      params: Object.fromEntries(params),
      ...(output === undefined ? {} : { output: this.checkOutput(output) }),
      ...(description ? { description } : {}),
    };
  }

  /** One taken apart where it is received has no name of its own: `({ title }: { title: string })` is an input. */
  private nameOf({ name }: ts.ParameterDeclaration, index: number): string {
    if (ts.isIdentifier(name)) return name.text;
    const isInputFree = this.declaration.parameters.every((other, at) =>
      ts.isIdentifier(other.name) ? other.name.text !== 'input' : at >= index,
    );

    return isInputFree ? 'input' : `input${index}`;
  }

  /** The answer, saying where it is no data when no schema says what of it goes out. */
  private checkOutput(output: DeclaredOutput): DeclaredOutput {
    const notData = OperationSource.hasSchema(output)
      ? undefined
      : this.returnType()?.nonDataPath(this.name);

    return notData
      ? { raw: OperationSource.rawText(output) ?? 'unknown', notData }
      : output;
  }

  private returnTypeNode(): ts.TypeNode | undefined {
    const {
      declaration,
      scanned: { checker, types },
    } = this;
    const signature = checker.getSignatureFromDeclaration(declaration);

    return (
      declaration.type ??
      ts.getJSDocReturnType(declaration) ??
      (signature && types.nodeOf(signature.getReturnType()))
    );
  }

  /** The first sentence of its doc comment. */
  private firstDocSentence(): string | undefined {
    const { text } = this.declaration.getSourceFile();
    const block = ts
      .getLeadingCommentRanges(text, this.declaration.pos)
      ?.findLast(({ pos }) => text.startsWith('/**', pos));
    const body =
      block &&
      text
        .slice(block.pos + 3, block.end - 2)
        .split('\n')
        .map((line) => line.replace(/^\s*\*/, '').trim())
        .join(' ')
        .trim();

    return body?.split(/(?<=\.)\s/)[0]?.trim() || undefined;
  }
}
