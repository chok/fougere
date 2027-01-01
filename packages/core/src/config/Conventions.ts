import type { ConventionsInput } from './ConventionsInput.js';

/** The directory of a frond for each kind of file it holds. */
export interface FrondDirectoryNames {
  entities: string;
  handlers: string;
  /** Every class the frond injects, told apart by what it extends. */
  services: string;
  seeds: string;
  /** What the domain computes with nothing injected; registered nowhere. */
  rules: string;
  /** What its shapes used to be — written by `fougere freeze`, replayed by `migrate`. */
  versions: string;
  /**
   * The words this frond adds to the declaration; read before `entities`.
   * Ex: a generator, a format, a boundary codec.
   */
  vocabulary: string;
  /** What rises and falls with the process, recognized by stating `up` or `down`. */
  extensions: string;
}

/**
 * The names the scan reads, a project changing those it wants.
 * Ex: `new Conventions({ fronds: 'domains' }).directoryOf('press', 'entities')` is `domains/press/entities/`.
 */
export class Conventions {
  static readonly default = new Conventions();

  /** The scope a frond's package name carries — `@fronds/blog`. */
  readonly scope: string;

  /** The directory holding fronds, below the project root. */
  readonly fronds: string;

  readonly dirs: FrondDirectoryNames;

  constructor({ scope = '@fronds', fronds = 'fronds', dirs }: ConventionsInput = {}) {
    this.scope = scope;
    this.fronds = fronds;
    this.dirs = {
      entities: 'entities',
      handlers: 'handlers',
      services: 'services',
      seeds: 'seeds',
      rules: 'rules',
      versions: 'versions',
      vocabulary: 'vocabulary',
      extensions: 'extensions',
      ...dirs,
    };
  }

  /** Every directory of a frond the scan reads, in the order it loads them. */
  get directories(): string[] {
    const {
      vocabulary,
      entities,
      handlers,
      services,
      seeds,
      rules,
      versions,
      extensions,
    } = this.dirs;

    return [
      ...new Set([
        vocabulary,
        entities,
        handlers,
        services,
        seeds,
        rules,
        versions,
        extensions,
      ]),
    ];
  }

  packageOf(frond: string): string {
    return `${this.scope}/${frond}`;
  }

  directoryOf(frond: string, kind: keyof FrondDirectoryNames): string {
    return `${this.fronds}/${frond}/${this.dirs[kind]}/`;
  }
}
