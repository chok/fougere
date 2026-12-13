import { loadTS, sourceOf, findDefaultClass } from './TypeProgram.js';

/** Whether a scanned class is `abstract`, which TypeScript erases. */
export async function parseAbstract(filePath: string): Promise<boolean> {
  const ts = await loadTS();

  return findDefaultClass(sourceOf(filePath))?.modifiers?.some((one) => one.kind === ts.SyntaxKind.AbstractKeyword) ?? false;
}

/** The type parameters a scanned class is written with, `['T']` of `Cache<T>`, which TypeScript erases. */
export async function parseGenerics(filePath: string): Promise<string[]> {
  const ts = await loadTS();
  const cls = findDefaultClass(sourceOf(filePath));

  return cls ? ts.getEffectiveTypeParameterDeclarations(cls).map((one) => one.name.text) : [];
}
