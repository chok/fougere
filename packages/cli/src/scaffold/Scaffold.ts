/** What a host adds to the shell its own tool writes, declared in `template/scaffold.json`. */
export interface Scaffold {
  /** The host's own scaffolder, run with `npx`, a major pinned — `{dir}` stands for the app. */
  create?: string[];
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  wire?: Wire;
  /** What the shell writes and Fougere's pages replace. */
  remove?: string[];
  /** Where TypeScript learns the facade module's path — the host's own place for an alias. */
  facade?: FacadePath;
}

/** The one config gesture that makes a host serve Fougere — three forms, one per kind of host. */
export type Wire =
  | {
      kind: 'nuxtModule';
      file: string;
      module: string;
      configKey?: string;
      options?: Record<string, unknown>;
    }
  | {
      kind: 'vitePlugin';
      file: string;
      from: string;
      imported: string;
      options?: Record<string, unknown>;
    }
  | {
      kind: 'wrapExport';
      file: string;
      from: string;
      imported: string;
      options?: Record<string, unknown>;
    };

/** Where the facade path is written: `paths` in a tsconfig, or `kit.alias` for a host that owns its `paths`. */
export type FacadePath =
  | { kind: 'paths'; file: string; compilerOptions?: Record<string, unknown> }
  | { kind: 'kitAlias'; file: string };
