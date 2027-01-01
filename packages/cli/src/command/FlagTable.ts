import pc from 'picocolors';

/** What is said of one word or flag of a command line. */
export interface Flag {
  /** As it is typed: `<version>`, `--dropped`. */
  name: string;
  type: string;
  isRequired: boolean;
  description?: string;
  default?: string;
}

/** The words and flags of a command line, one a line, under one another. */
export class FlagTable {
  constructor(private readonly flags: readonly Flag[]) {}

  lines(): string[] {
    const [name, type] = [
      this.widthOf((flag) => flag.name),
      this.widthOf((flag) => flag.type),
    ];

    return this.flags.map((flag) =>
      `  ${pc.cyan(flag.name.padEnd(name))}  ${pc.dim(flag.type.padEnd(type))}  ${this.helpOf(flag)}`.trimEnd(),
    );
  }

  private helpOf({ isRequired, description, default: value }: Flag): string {
    return [
      isRequired ? 'required' : '',
      description,
      value === undefined ? '' : pc.dim(`${value} by default`),
    ]
      .filter(Boolean)
      .join(' — ');
  }

  private widthOf(read: (flag: Flag) => string): number {
    return Math.max(0, ...this.flags.map((flag) => read(flag).length));
  }
}
