import type ts from '@typescript/typescript6';

/** Where a value the scan holds was written, which is how a generated file imports it. */
export class Origin {
  private static readonly known = new WeakMap<object, Origin>();

  private constructor(
    readonly name: string,
    readonly filePath: string,
    /** The value is what the function of this name answered. */
    readonly isAnswer = false,
  ) {}

  static of(value: object): Origin | undefined {
    return Origin.known.get(value);
  }

  /** The value of a name, exported by a file. */
  static exported(value: object, name: string, filePath: string): void {
    Origin.known.set(value, new Origin(name, filePath));
  }

  /** What a function of the project or of a package answered, ex: `Create(Post)`. */
  static answered(value: object, { name, declarations }: ts.Symbol): void {
    const filePath = declarations?.[0]?.getSourceFile().fileName;
    if (filePath) Origin.known.set(value, new Origin(name, filePath, true));
  }
}
