import type ts from '@typescript/typescript6';

/** Where a value the scan holds was written, which is how a generated file imports it. */
export class Origin {
  private static readonly origins = new WeakMap<object, Origin>();

  private constructor(
    readonly name: string,
    readonly filePath: string,
    /** The value is what the function of this name answered. */
    readonly isCallResult = false,
  ) {}

  static for(value: object): Origin | undefined {
    return Origin.origins.get(value);
  }

  /** The value of a name, exported by a file. */
  static recordExport(value: object, name: string, filePath: string): void {
    Origin.origins.set(value, new Origin(name, filePath));
  }

  /** What a function of the project or of a package answered, ex: `Create(Post)`. */
  static recordCall(value: object, { name, declarations }: ts.Symbol): void {
    const filePath = declarations?.[0]?.getSourceFile().fileName;
    if (filePath) Origin.origins.set(value, new Origin(name, filePath, true));
  }
}
