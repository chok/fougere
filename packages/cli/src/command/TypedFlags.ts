import { kebabOf } from '@fougere/core/contract';

/**
 * The flags of a command line, as text; a name repeated is a list.
 * Ex: `--title Hi --tag a --tag=b --pinned`.
 */
export class TypedFlags {
  private readonly values = new Map<string, string | true | string[]>();

  constructor(tokens: readonly string[]) {
    for (let index = 0; index < tokens.length; index++) {
      const [, name, attached] = /^--([^=]+)(?:=(.*))?$/s.exec(tokens[index]!) ?? [];
      if (name === undefined) continue;

      const next = tokens[index + 1];
      const follows =
        attached === undefined && next !== undefined && !next.startsWith('--');
      if (follows) index++;
      this.add(name, attached ?? (follows ? next : true));
    }
  }

  /** Every flag, under the name `names` gives it: `--published-at` is `publishedAt` when one is called so. */
  entries(names: readonly string[]): [string, string | true | string[]][] {
    const nameOf = new Map(names.map((name) => [kebabOf(name), name]));

    return [...this.values].map(([flag, value]) => [nameOf.get(flag) ?? flag, value]);
  }

  private add(name: string, value: string | true): void {
    const previous = this.values.get(name);
    if (previous === undefined || previous === true || value === true)
      this.values.set(name, value);
    else this.values.set(name, [previous, value].flat());
  }
}
