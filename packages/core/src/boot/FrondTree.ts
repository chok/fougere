import { Conventions } from '../config/Conventions.js';
import type { FrondEntries } from '../config/FrondEntries.js';
import { FrondKey } from '../config/FrondKey.js';
import { FrondSettings, type FrondSetting } from '../config/FrondSettings.js';
import type { Frond } from '../descriptor/Frond.js';
import { nameOf, type FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import { Fronds } from '../descriptor/Fronds.js';
import type { Diagnostic } from '../diagnostic.js';

interface FrondTreeOptions {
  remotes?: Readonly<Record<string, string>>;
  /** This process carries a subset of the project — its entry in `processes:` — so an absent name is expected. */
  isNarrowed?: boolean;
  conventions?: Conventions;
  /** Held as one value, which a frond a family inherits from may keep. */
  isValue?: (entity: string) => boolean;
}

/** Which frond extends which: what `fronds:` says, against what this process actually holds. */
export class FrondTree {
  /** Each child, with the frond it extends. */
  readonly parents: ReadonlyMap<string, string>;

  readonly refusals: Diagnostic[] = [];

  private readonly entries: readonly FrondSetting[];

  private readonly conventions: Conventions;

  constructor(
    entries: FrondEntries | undefined,
    private readonly fronds: Fronds,
    private readonly options: FrondTreeOptions = {},
  ) {
    this.entries = entries === undefined ? [] : new FrondSettings(entries).all;
    this.conventions = options.conventions ?? new Conventions();

    this.refuseSharedNames();
    this.refuseChains();
    this.refuseParents();
    this.refuseUnknown();
    this.parents = new Map(
      this.entries
        .filter(
          (entry) =>
            fronds.named(entry.key) &&
            entry.extends !== undefined &&
            fronds.named(entry.extends),
        )
        .map((entry) => [entry.key, entry.extends!] as const),
    );
  }

  /** The fronds as a boot would nest them, for a reader that does not boot. */
  static nested(
    fronds: readonly FrondDescriptor[],
    entries: FrondEntries | undefined,
  ): Fronds {
    return new FrondTree(entries, Fronds.list(fronds), { isNarrowed: true }).apply();
  }

  /** The fronds as the tree makes them: a child serves its parent's handlers, a parent serves nothing. */
  apply(): Fronds {
    return this.fronds.extending(this.parents);
  }

  private refuseSharedNames(): void {
    for (const [name, [, second]] of Map.groupBy(this.fronds, (frond) => frond.name)) {
      if (!second) continue;
      const paths = this.fronds
        .filter((frond) => frond.name === name)
        .map((frond) => frond.source.path);

      this.refuse(
        'frond-named-twice',
        second.source.path,
        name,
        `Two fronds are named '${name}', from ${paths.join(' and ')}. ` +
          'A package extended by a frond is imported for it: list it once, in fronds.ts or in fougere.config.ts.',
        name,
      );
    }
  }

  /** One level: the frond an `extends` names may not extend another. */
  private refuseChains(): void {
    for (const entry of this.entries) {
      const parent = this.entries.find((one) => one.key === entry.extends);
      if (parent?.extends === undefined) continue;

      this.refuse(
        'frond-extends-chain',
        'fougere.config.ts',
        entry.path,
        `The frond '${entry.key}' extends '${entry.extends}', which extends '${parent.extends}'. ` +
          'A frond can extend only one level. Move what they share into the frond they both extend.',
      );
    }
  }

  private refuseParents(): void {
    const children = Map.groupBy(
      this.entries.filter((entry) => entry.extends !== undefined),
      (entry) => entry.extends!,
    );
    for (const [name, entries] of children) {
      const parent = this.fronds.named(name);
      if (!parent) continue;

      const names = entries.map((entry) => entry.key);
      this.refusePlaced(parent, names);
      this.refuseEntities(parent, names);
      for (const child of names)
        this.refuseSameNamedClasses(parent, this.fronds.named(child));
    }
  }

  /** A parent serves nothing, so nothing could move it. */
  private refusePlaced({ name, source }: Frond, children: readonly string[]): void {
    const url = this.options.remotes?.[name];
    if (url === undefined) return;

    this.refuse(
      'frond-parent-remote',
      source.path,
      name,
      `The frond '${name}' is extended by ${this.quoted(children)}, so it cannot have an address (${url}). ` +
        'Run one of them in that process instead.',
      name,
    );
  }

  private refuseEntities({ name, entities }: Frond, children: readonly string[]): void {
    const rows = entities.filter((entity) => !this.options.isValue?.(entity.name));
    if (rows.length === 0) return;

    this.refuse(
      'frond-parent-entities',
      rows[0]!.filePath,
      name,
      `The frond '${name}' is extended by ${this.quoted(children)}, so it cannot have entities ` +
        `(${rows.map((entity) => entity.name).join(', ')}). Move them into one of them, ` +
        `and import them from there: import X from '${this.conventions.packageOf(children[0]!)}/${this.conventions.dirs.entities}/X.js'.`,
      name,
    );
  }

  /** A class takes the place of its parent's by its name: one that does not extend it took it by accident. */
  private refuseSameNamedClasses(parent: Frond, child: Frond | undefined): void {
    for (const mine of child?.providers ?? []) {
      const name = nameOf(mine);
      const theirs = parent.providers.find((provider) => nameOf(provider) === name);
      if (
        !theirs ||
        mine.ctor === theirs.ctor ||
        mine.ctor.prototype instanceof theirs.ctor
      )
        continue;

      this.refuse(
        'frond-class-taken',
        mine.filePath,
        name,
        `The frond '${child!.name}' has a class ${name}, and so does '${parent.name}', which it extends` +
          `${theirs.filePath ? `, in ${theirs.filePath}` : ''}. ` +
          `To replace the one of '${parent.name}', extend it. Otherwise rename yours.`,
        child!.name,
      );
    }
  }

  private refuseUnknown(): void {
    const names = this.quoted(this.fronds.map((frond) => frond.name));

    for (const entry of this.entries) {
      const frond = this.fronds.named(entry.key);
      if (!frond) {
        if (this.isExpectedAbsent(entry)) continue;
        this.refuse(
          'frond-unknown',
          'fougere.config.ts',
          entry.path,
          this.absent(entry, names),
        );
        continue;
      }

      if (entry.extends === undefined || this.fronds.named(entry.extends)) continue;
      this.refuse(
        'frond-extends-unknown',
        frond.source.path,
        entry.path,
        `The frond '${entry.key}' extends '${entry.extends}', and no frond is named so. This project has: ${names}.`,
        frond.name,
      );
    }
  }

  /** A frond that only extends a package has a directory of its own as soon as the package asks it for a class. */
  private absent({ key, path, extends: extended }: FrondSetting, names: string): string {
    const asked =
      this.fronds
        .named(extended ?? '')
        ?.providers.filter(({ abstract }) => abstract)
        .map(({ ctor }) => ctor.name) ?? [];
    if (asked.length === 0)
      return `No frond is named '${path}'. This project has: ${names}.`;

    return `'${extended}' asks for a class of yours that extends ${asked.join(', ')}. Write it in ${this.conventions.directoryOf(key, 'services')}.`;
  }

  private isExpectedAbsent({ key }: FrondSetting): boolean {
    const isPlacedElsewhere =
      this.options.remotes !== undefined && key in this.options.remotes;

    return (
      new FrondKey(key).isModule() ||
      isPlacedElsewhere ||
      this.fronds.length === 0 ||
      this.options.isNarrowed === true
    );
  }

  private quoted(names: readonly string[]): string {
    return names.map((name) => `'${name}'`).join(', ');
  }

  private refuse(
    code: string,
    filePath: string,
    subject: string,
    message: string,
    frond?: string,
  ): void {
    this.refusals.push({
      severity: 'blocking',
      code,
      filePath,
      subject,
      message,
      ...(frond === undefined ? {} : { frond }),
    });
  }
}
