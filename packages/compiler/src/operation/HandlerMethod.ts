import ts from '@typescript/typescript6';
import type { DeclaredOperation, DeclaredOutput } from '@fougere/core/node';
import type { ScannedClass } from '../source/ScannedClass.js';
import { AnsweredType } from './AnsweredType.js';
import type { Bound } from '../type/Bound.js';
import { Declared } from './Declared.js';

/** One public method of a handler: where its types are written, and what stands for the generics of the class declaring it. */
export class HandlerMethod {
  constructor(
    readonly name: string,
    readonly declaration: ts.SignatureDeclaration,
    private readonly bound: Bound,
    private readonly scanned: ScannedClass,
  ) {}

  /** What it hands back, as TypeScript resolves it. */
  answered(): AnsweredType | undefined {
    return AnsweredType.of(this.declaration, this.scanned);
  }

  /** Its signature, copied as the values an author writes. */
  async read(): Promise<DeclaredOperation> {
    const { declaration, bound, scanned: { types } } = this;
    const params = await Promise.all(declaration.parameters.map(async (param) => [param.name.getText(), await types.param(param, bound)] as const));
    const output = await types.answer(this.returnedNode(), bound);
    const description = this.sentence();

    return {
      params: Object.fromEntries(params),
      ...(output === undefined ? {} : { output: this.judged(output) }),
      ...(description ? { description } : {}),
    };
  }

  /** The answer, saying where it is no data when no schema says what of it goes out. */
  private judged(output: DeclaredOutput): DeclaredOutput {
    const notData = Declared.schemasIn(output) ? undefined : this.answered()?.notData(this.name);

    return notData ? { raw: Declared.textOf(output) ?? 'unknown', notData } : output;
  }

  private returnedNode(): ts.TypeNode | undefined {
    const { declaration, scanned: { checker, types } } = this;
    const signature = checker.getSignatureFromDeclaration(declaration);

    return declaration.type ?? ts.getJSDocReturnType(declaration) ?? (signature && types.nodeOf(signature.getReturnType()));
  }

  /** The first sentence of its doc comment. */
  private sentence(): string | undefined {
    const { text } = this.declaration.getSourceFile();
    const block = ts.getLeadingCommentRanges(text, this.declaration.pos)?.findLast(({ pos }) => text.startsWith('/**', pos));
    const body = block && text.slice(block.pos + 3, block.end - 2)
      .split('\n')
      .map((line) => line.replace(/^\s*\*/, '').trim())
      .join(' ')
      .trim();

    return body?.split(/(?<=\.)\s/)[0]?.trim() || undefined;
  }
}
