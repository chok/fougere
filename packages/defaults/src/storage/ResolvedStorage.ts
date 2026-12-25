import type { App, SourceRouting, ValueSources } from '@fougere/core';

/** The data layer of an app, whoever composed it. */
export interface ResolvedStorage extends SourceRouting {
  storageFactory: ((entity: any, name: string) => any) | undefined;
  /** The database of a source that has one, as its adapter knows it. */
  databaseOf?: (source: string) => unknown;
  /** Every source, the default one first. */
  sources?: () => string[];
  /** Brings the schema up to date, and answers what it could not. */
  migrate?: (app: App) => Promise<string | void>;
  /** What `migrate` would create, READ — the dual the boot checks and never writes past. */
  pending?: (app: App) => Promise<string[]>;
  /** The entities held as one value each, and where each is read — absent when `values:` lists none. */
  values?: ValueSources;
  /** Close every engine this opened — the dual of opening them, declared by whoever did. */
  close?: () => Promise<void>;
}
