import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { PackageManager } from '../scaffold/PackageManager.js';
import type { Catalog, Kind, Piece, Plan } from './Plan.js';

/** A plan, and what can be said of it before anything is written. */
export class ProjectPlan implements Plan {
  private static readonly KINDS = ['fronds', 'apps'] as const;

  private static readonly FLAG: Record<Kind, string> = {
    fronds: '--frond',
    apps: '--app',
  };

  private static readonly PROJECT = /^[a-z0-9][a-z0-9._-]*$/;

  private static readonly PIECE = /^[a-z][a-z0-9-]*$/;

  readonly name: string;

  readonly fronds: Piece[];

  readonly apps: Piece[];

  constructor({ name, fronds, apps }: Plan) {
    this.name = name;
    this.fronds = fronds;
    this.apps = apps;
  }

  /** The flags, read as a plan — or `undefined` when they state no composition and the composer should ask. */
  static fromFlags({
    name = '',
    frond = '',
    app = '',
    blank = false,
  }: {
    name?: string;
    frond?: string;
    app?: string;
    blank?: boolean;
  }): ProjectPlan | undefined {
    if (!blank && !frond && !app) return undefined;

    return new ProjectPlan({
      name,
      fronds: ProjectPlan.piecesOf(frond),
      apps: ProjectPlan.piecesOf(app),
    });
  }

  /** Throws when no directory of a project could be called so. */
  static refusePiece(kind: Kind, name: string): void {
    if (!ProjectPlan.PIECE.test(name)) throw new Error(ProjectPlan.misnamed(kind, name));
  }

  private static misnamed(kind: Kind, name: string): string {
    return `'${name}' is not ${kind === 'fronds' ? 'a frond' : 'an app'} name: a lowercase letter, then letters, digits and '-'.`;
  }

  private static piecesOf(flag: string): Piece[] {
    return flag
      .split(',')
      .map((piece) => piece.trim())
      .filter(Boolean)
      .map((piece) => {
        const [template = piece, name = template, ...rest] = piece.split(':');
        if (rest.length)
          throw new Error(
            `'${piece}' is a template and a name, 'blog:news' — one colon at most.`,
          );

        return { template, name };
      });
  }

  /** The dual of `of`: the line that writes this plan again, with no prompt. */
  command(manager = new PackageManager('npm')): string {
    const flags = this.kinds().flatMap((kind) => [
      ProjectPlan.FLAG[kind],
      this[kind]
        .map(({ template, name }) =>
          name === template ? template : `${template}:${name}`,
        )
        .join(','),
    ]);

    return manager.create([
      this.name || '<name>',
      ...(flags.length ? flags : ['--blank']),
    ]);
  }

  /** The directories it writes, drawn as a tree. */
  tree(): string[] {
    const entries: [string, Piece[]][] = [
      ['fougere.config.ts', []],
      ['package.json', []],
      ...this.kinds().map((kind): [string, Piece[]] => [`${kind}/`, this[kind]]),
    ];

    return [
      `${this.name || '<name>'}/`,
      ...entries.flatMap(([entry, pieces], index) => {
        const isLast = index === entries.length - 1;

        return [
          `${this.branch(isLast)} ${entry}`,
          ...pieces.map(
            (piece, at) =>
              `${isLast ? '   ' : '│  '}${this.branch(at === pieces.length - 1)} ${piece.name}/`,
          ),
        ];
      }),
    ];
  }

  /** Ex: `fronds: blog · apps: nuxt`. */
  summary(): string {
    return (
      this.kinds()
        .map((kind) => `${kind}: ${this[kind].map(({ name }) => name).join(', ')}`)
        .join(' · ') || 'an empty workspace'
    );
  }

  /** Everything that stops it from being written, in the order a reader fixes it. */
  refusals(
    catalog: Catalog,
    { cwd, replace = false }: { cwd: string; replace?: boolean },
  ): string[] {
    return [
      ...this.nameRefusals(cwd, replace),
      ...ProjectPlan.KINDS.flatMap((kind) => this.pieceRefusals(kind, catalog[kind])),
    ];
  }

  private kinds(): Kind[] {
    return ProjectPlan.KINDS.filter((kind) => this[kind].length > 0);
  }

  private branch(isLast: boolean): string {
    return isLast ? '└─' : '├─';
  }

  private nameRefusals(cwd: string, replace: boolean): string[] {
    const { name } = this;
    if (!name) return ['The project has no name — fougere new <name>.'];
    if (!ProjectPlan.PROJECT.test(name))
      return [
        `'${name}' is not a package name: lowercase letters, digits, '.', '_' and '-'.`,
      ];
    if (existsSync(join(cwd, name)) && !replace)
      return [
        `${name}/ already exists — pick another name, or pass --force to replace it.`,
      ];

    return [];
  }

  private pieceRefusals(kind: Kind, templates: readonly string[]): string[] {
    const names = this[kind].map((piece) => piece.name);

    return this[kind].flatMap(({ template, name }, index) => [
      ...(templates.includes(template)
        ? []
        : [
            `No ${kind} template '${template}' — available: ${templates.join(', ') || '(none)'}.`,
          ]),
      ...(ProjectPlan.PIECE.test(name) ? [] : [ProjectPlan.misnamed(kind, name)]),
      ...(names.indexOf(name) === index
        ? []
        : [`Two ${kind} are called '${name}' — rename one.`]),
    ]);
  }
}
