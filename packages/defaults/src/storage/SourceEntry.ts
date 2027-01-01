import { existsSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import {
  BootError,
  Sources,
  type Reason,
  type Source,
  type SourceConfig,
} from '@fougere/core';
import { createMemorySource } from '@fougere/adapter-memory';
import type { SourceEntities } from './SourceEntities.js';

type Entry = Record<string, unknown>;

/** One entry of `sources:`: the entities it lists, and the place its type opens. */
export class SourceEntry {
  private readonly rows?: string[];

  private readonly values?: string[];

  private readonly options: Entry;

  constructor(
    private readonly name: string,
    config: SourceConfig,
    private readonly root?: string,
  ) {
    const { rows, values, ...options } = config;
    this.rows = rows;
    this.values = values;
    this.options = options;
  }

  open(): SourceEntities {
    return this.with(Sources.open(this.anchored(), this.path));
  }

  /** The same entry with nothing opened, its rows standing in memory. */
  unopened(): SourceEntities {
    return this.with(createMemorySource());
  }

  /** Why it would not open, read from its entry and from what is installed in these directories. */
  refusals(directories: readonly string[]): readonly Reason[] {
    try {
      Sources.check(this.options, this.path, directories);

      return [];
    } catch (cause) {
      if (cause instanceof BootError) return cause.reasons;
      throw cause;
    }
  }

  private get path(): string {
    return `sources.${this.name}`;
  }

  private with(source: Source): SourceEntities {
    const { type } = this.options;
    const readOnly = typeof type === 'string' ? Sources.find(type)?.readOnly : undefined;

    return {
      source,
      rows: this.rows,
      values: this.values,
      ...(readOnly && { readOnly }),
    };
  }

  /** A relative `path:` counted from the directory of the config that wrote it. */
  private anchored(): Entry {
    const { path } = this.options;
    if (!this.root || typeof path !== 'string' || path === ':memory:' || isAbsolute(path))
      return this.options;

    const besideConfig = resolve(this.root, path);
    const besideProcess = resolve(process.cwd(), path);
    if (
      besideProcess !== besideConfig &&
      existsSync(besideProcess) &&
      !existsSync(besideConfig)
    ) {
      process.emitWarning(
        `${path} resolves to ${besideConfig} beside the config that named it, and a database ` +
          `already sits at ${besideProcess}. Fougere opens the first; move the file, or write the path you mean.`,
      );
    }

    return { ...this.options, path: besideConfig };
  }
}
