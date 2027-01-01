import { FougereError } from '@fougere/core';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import type { Store, Values } from '@fougere/core';
import { FieldSet, Shapes, Visibility, type SchemaView } from '@fougere/schema';
import { FileFormat } from './FileFormat.js';

/** The rows of one entity, a file each, named after its key. */
export class FileStore implements Store {
  constructor(
    private readonly directory: string,
    private readonly entity: SchemaView,
    private readonly format: FileFormat,
  ) {}

  get client(): string {
    return this.directory;
  }

  async get(key: string): Promise<Values | undefined> {
    const file = this.fileOf(key);

    return file === undefined ? undefined : this.read(file, key);
  }

  async has(key: string): Promise<boolean> {
    return this.fileOf(key) !== undefined;
  }

  /** Written beside, then put in its place at once: who reads meanwhile gets the row before or the row after. */
  async set(key: string, values: Values): Promise<void> {
    await mkdir(this.directory, { recursive: true });
    const file =
      this.fileOf(key) ??
      join(this.directory, FileStore.nameOf(key) + this.format.extensions[0]);
    const draft = join(this.directory, `.${randomUUID()}.tmp`);
    try {
      await writeFile(draft, FileFormat.for(file)!.write(values), 'utf8');
      await rename(draft, file);
    } catch (failure) {
      await rm(draft, { force: true });
      throw failure;
    }
  }

  async delete(key: string): Promise<boolean> {
    const file = this.fileOf(key);
    if (file === undefined) return false;
    await rm(file);

    return true;
  }

  async all(): Promise<Values[]> {
    const files = (await this.names()).filter(
      (name) => FileFormat.for(name) !== undefined,
    );
    const keys = new Set(files.map(FileStore.keyOf));
    const rows = await Promise.all([...keys].map((key) => this.get(key)));

    return rows.filter((row) => row !== undefined);
  }

  /** The file of a key, whether this source wrote its name or a person did: `mon%20article.json`, `mon article.json`. */
  fileOf(key: string): string | undefined {
    const found = [...new Set([FileStore.nameOf(key), key])]
      .flatMap((name) =>
        FileFormat.extensions.map((extension) => join(this.directory, name + extension)),
      )
      .filter((file) => existsSync(file));
    if (found.length > 1) {
      throw new Error(
        `source 'file': the row '${key}' is written twice — ${found.join(' and ')}. Keep one.`,
      );
    }

    return found[0];
  }

  private async names(): Promise<string[]> {
    try {
      return await readdir(this.directory);
    } catch (failure) {
      if (FileStore.isAbsence(failure)) return [];
      throw failure;
    }
  }

  /** What a file holds, nothing when it was deleted meanwhile. */
  private async read(file: string, key: string): Promise<Values | undefined> {
    try {
      return this.valuesOf(
        FileFormat.for(file)!.parse(await readFile(file, 'utf8')),
        key,
      );
    } catch (failure) {
      if (FileStore.isAbsence(failure)) return undefined;
      throw new Error(
        `source 'file': ${file} cannot be read. ${FougereError.from(failure).message}`,
        { cause: failure },
      );
    }
  }

  /** A row that does not say its key has the one its file is named after. */
  private valuesOf(written: unknown, key: string): Values {
    if (typeof written !== 'object' || written === null || Array.isArray(written))
      throw new Error('It holds no fields.');
    const fields = this.entity.getFields();
    const { primary } = new FieldSet(fields);
    const named =
      primary === undefined
        ? {}
        : { [primary]: Shapes.fromText(fields[primary]!.shape, key) };

    return new Visibility(fields).decode({ ...named, ...written });
  }

  private static nameOf(key: string): string {
    if (key.includes('/') || key.includes('\\') || key === '.' || key === '..') {
      throw new Error(`source 'file': the key '${key}' cannot be used as a file name.`);
    }

    return encodeURIComponent(key);
  }

  private static keyOf(this: void, file: string): string {
    const name = file.slice(0, -extname(file).length);
    try {
      return decodeURIComponent(name);
    } catch {
      return name;
    }
  }

  private static isAbsence(failure: unknown): boolean {
    return (failure as { code?: string }).code === 'ENOENT';
  }
}
