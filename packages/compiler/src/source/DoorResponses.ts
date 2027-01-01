import ts from '@typescript/typescript6';
import type { DeclaredAnswer } from '@fougere/core/descriptor';
import type { ScannedClass } from './ScannedClass.js';

/** What a class standing at a door may answer in an operation's place, read off what its methods return. */
export class DoorResponses {
  constructor(private readonly scanned: ScannedClass) {}

  /** Every `status` written as a literal, with its `headers`, by the method answering it. */
  byMethod(): Record<string, DeclaredAnswer[]> {
    const read = this.scanned
      .ownMethods()
      .map((method) => [method.name.getText(), this.answersOf(method)] as const);

    return Object.fromEntries(read.filter(([, answers]) => answers.length > 0));
  }

  private answersOf(method: ts.MethodDeclaration): DeclaredAnswer[] {
    const { checker } = this.scanned;
    const signature = checker.getSignatureFromDeclaration(method);
    if (!signature) return [];
    const returnType = checker.getReturnTypeOfSignature(signature);

    return this.membersOf(checker.getAwaitedType(returnType) ?? returnType).flatMap(
      (answer) => {
        const status = answer.getProperty('status');
        const codes = status
          ? this.membersOf(checker.getTypeOfSymbolAtLocation(status, method))
          : [];
        const headers = this.headersOf(answer, method);

        return codes.flatMap((code) =>
          code.isNumberLiteral() ? [{ status: code.value, headers }] : [],
        );
      },
    );
  }

  private headersOf(answer: ts.Type, method: ts.MethodDeclaration): string[] {
    const { checker } = this.scanned;
    const headers = answer.getProperty('headers');

    return headers
      ? checker
          .getPropertiesOfType(
            checker.getNonNullableType(
              checker.getTypeOfSymbolAtLocation(headers, method),
            ),
          )
          .map((header) => header.name)
      : [];
  }

  private membersOf(type: ts.Type): readonly ts.Type[] {
    return type.isUnion() ? type.types : [type];
  }
}
