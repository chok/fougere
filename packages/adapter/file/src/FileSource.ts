import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { storageOver, type Source, type SourceView, type Values } from '@fougere/core';
import { lowerFirst, type SchemaView } from '@fougere/schema';
import { FileFormat } from './FileFormat.js';
import { FileStore } from './FileStore.js';

export interface FileSourceOptions {
  /** The directory the entity directories sit under. */
  path: string;
  /** What a new row is written in — `json` when unsaid. A row already on disk keeps its own. */
  format?: FileFormat['name'];
}

/** Files, one per row in a directory per entity, and one per value beside them. */
export class FileSource implements Source {
  readonly name: string;

  readonly storageFactory = storageOver((entity, name) =>
    this.storeIn(join(this.name, name), entity),
  );

  private readonly format: FileFormat;

  constructor({ path, format = 'json' }: FileSourceOptions) {
    this.name = path;
    this.format = FileFormat.named(format);
  }

  value(entity: SchemaView, name: string): Promise<Values | undefined> {
    return this.storeIn(this.name, entity).get(lowerFirst(name));
  }

  valueAt(entity: SchemaView, name: string): string {
    return (
      this.storeIn(this.name, entity).fileOf(lowerFirst(name)) ??
      `${join(this.name, lowerFirst(name))}.${FileFormat.NAMES.join('|')}, which does not exist`
    );
  }

  async migrate(view: SourceView): Promise<void> {
    for (const directory of this.directoriesOf(view))
      await mkdir(directory, { recursive: true });
  }

  async pending(view: SourceView): Promise<string[]> {
    return this.directoriesOf(view)
      .filter((directory) => !existsSync(directory))
      .map((directory) => `${directory} — no directory`);
  }

  private directoriesOf({ entities }: SourceView): string[] {
    return [...entities.keys()].map((name) => join(this.name, lowerFirst(name)));
  }

  private storeIn(directory: string, entity: SchemaView): FileStore {
    return new FileStore(directory, entity, this.format);
  }
}
