/** What a class's body says beside its signatures: what it refuses, and what a door link may answer. */
import type { DeclaredAnswer } from '@fougere/core/descriptor';
import type { DeclaredError } from '@fougere/core';
import { Refusals } from './Refusals.js';
import { loadTS, checkedSourceOf, findDefaultClass, projectOf } from './TypeProgram.js';

/** What each method a file's class writes may refuse, by its name. */
export async function parseRefusals(filePath: string, projectRoot?: string): Promise<Map<string, DeclaredError[]>> {
  const typescript = await loadTS();
  const refusals = Refusals.in(projectOf(filePath, projectRoot).program);
  const methods = findDefaultClass(checkedSourceOf(filePath, projectRoot).source)?.members.filter(typescript.isMethodDeclaration) ?? [];

  return new Map(methods.map((method) => [method.name.getText(), refusals.of(method)] as const).filter(([, errors]) => errors.length > 0));
}

/** What each method of a door link declares it may answer: every `status` literal, with its `headers` keys. */
export async function parseDeclaredAnswers(filePath: string, projectRoot?: string): Promise<Map<string, DeclaredAnswer[]>> {
  const ts = await loadTS();
  const { source, checker } = checkedSourceOf(filePath, projectRoot);
  const cls = findDefaultClass(source);
  const declared = new Map<string, DeclaredAnswer[]>();
  if (!cls) return declared;

  for (const member of cls.members) {
    if (!ts.isMethodDeclaration(member) || !member.name || !ts.isIdentifier(member.name)) continue;
    const signature = checker.getSignatureFromDeclaration(member);
    if (!signature) continue;

    const returned = checker.getReturnTypeOfSignature(signature);
    const awaited = checker.getAwaitedType(returned) ?? returned;
    const answers = (awaited.isUnion() ? awaited.types : [awaited]).flatMap((one) => {
      const status = one.getProperty('status');
      if (!status) return [];
      const statusType = checker.getTypeOfSymbolAtLocation(status, member);
      const codes = (statusType.isUnion() ? statusType.types : [statusType]).flatMap((code) => (code.isNumberLiteral() ? [code.value] : []));
      const headersSymbol = one.getProperty('headers');
      const headers = headersSymbol
        ? checker.getPropertiesOfType(checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(headersSymbol, member))).map((key) => key.name)
        : [];

      return codes.map((code) => ({ status: code, headers }));
    });
    if (answers.length > 0) declared.set(member.name.text, answers);
  }

  return declared;
}
