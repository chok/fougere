import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { CrossingsReporter } from '../fault/CrossingsReporter.js';

type Settings = Record<string, unknown>;
type Aliases = Settings | readonly unknown[];

interface ProjectFacts {
  root: string;
  /** The directory the project keeps its fronds in. */
  fronds: string;
  aliases: Record<string, string>;
  /** Whether `processes:` names one, which is what makes `tests/` run twice. */
  isSplit: boolean;
  hasPlatform: boolean;
}

/** The Vitest configuration of a project, what the project adds standing beside it and never in its place. */
export class TestConfig {
  constructor(
    private readonly project: ProjectFacts,
    private readonly added: Settings,
  ) {}

  settings(): Settings {
    return { ...this.added, resolve: this.resolve(), test: this.test() };
  }

  private resolve(): Settings {
    const added = (this.added.resolve ?? {}) as Settings & {
      alias?: Aliases;
      dedupe?: string[];
    };
    const graphql = TestConfig.graphqlDirectory();
    const alias = { ...this.project.aliases, ...(graphql && { graphql }) };

    return {
      ...added,
      alias: TestConfig.aliases(alias, added.alias),
      dedupe: [...(graphql ? ['graphql'] : []), ...(added.dedupe ?? [])],
    };
  }

  private test(): Settings {
    const added = (this.added.test ?? {}) as Settings & {
      provide?: Settings;
      reporters?: unknown;
    };

    return {
      include: ['tests/**/*.test.ts', `${this.project.fronds}/*/tests/**/*.test.ts`],
      server: { deps: { inline: [/@fougere\//, '@pothos/core'] } },
      testTimeout: 20_000,
      ...added,
      provide: { ...added.provide, fougerePlatform: this.project.hasPlatform },
      projects: this.projects(),
      ...(this.project.isSplit && {
        reporters: [
          added.reporters ?? 'default',
          new CrossingsReporter(this.project.root),
        ].flat(),
      }),
    };
  }

  private projects(): Settings[] {
    const monolith = { extends: true, test: { name: 'monolith' } };
    if (!this.project.isSplit) return [monolith];

    return [
      monolith,
      {
        extends: true,
        test: {
          name: 'split',
          include: ['tests/**/*.test.ts'],
          provide: { fougereSplit: true },
        },
      },
    ];
  }

  /** Vite takes aliases as an object or as a list, which cannot be spread into one another. */
  private static aliases(own: Record<string, string>, added: Aliases = {}): Aliases {
    if (!Array.isArray(added)) return { ...own, ...added };

    return [
      ...added,
      ...Object.entries(own).map(([find, replacement]) => ({ find, replacement })),
    ];
  }

  /** `graphql` loaded twice refuses its own types, so every import of it is sent to one copy. */
  private static graphqlDirectory(): string | undefined {
    try {
      return dirname(createRequire(import.meta.url).resolve('graphql'));
    } catch {
      return undefined;
    }
  }
}
