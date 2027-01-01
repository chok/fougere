import type ts from '@typescript/typescript6';
import type { DeclaredError } from '@fougere/core';
import type { ScanContext } from './ScanContext.js';

/** The error classes one scan met, each loaded once from the file that exports it. */
export class ErrorClasses {
  private readonly bySymbol = new Map<ts.Symbol, Promise<DeclaredError | undefined>>();

  constructor(private readonly context: ScanContext) {}

  classFor(symbol: ts.Symbol): Promise<DeclaredError | undefined> {
    const known = this.bySymbol.get(symbol) ?? this.load(symbol);
    this.bySymbol.set(symbol, known);

    return known;
  }

  private async load(symbol: ts.Symbol): Promise<DeclaredError | undefined> {
    const value = await this.context.modules.valueOf(symbol);
    if (typeof value === 'function' && 'kind' in value)
      return value as unknown as DeclaredError;
    this.refuse(symbol);

    return undefined;
  }

  private refuse({ name, declarations }: ts.Symbol): void {
    this.context.record({
      severity: 'blocking',
      code: 'error-not-exported',
      filePath: declarations?.[0]?.getSourceFile().fileName,
      subject: name,
      message:
        `${name} is thrown by an operation and its file does not export it, so what the operation refuses cannot be told. ` +
        `Write \`export class ${name}\`.`,
    });
  }
}
