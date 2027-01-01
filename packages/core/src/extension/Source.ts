import { FougereError } from '@fougere/error';
import { Registry, type RegisterOptions } from '@fougere/registry';
import { Role, type Format, type OnDelete, type SchemaView } from '@fougere/schema';
import { BootError } from '../BootError.js';
import { ConfigEntry } from '../ConfigEntry.js';
import type { StorageFactory } from '../storage/StorageFactory.js';
import type { Constraint } from './Constraint.js';
import type { SourceView } from './SourceView.js';

/** Whether an entity asks for one, anywhere but on its key. */
export function declares(schema: SchemaView, constraint: Constraint): boolean {
  const fields = Object.values(schema.getFields());
  if (constraint === 'relation')
    return fields.some((field) => new Role(field).relation?.kind === 'one');
  if (schema.getUnique().length > 0) return true;

  return fields.some((field) => new Role(field).unique);
}

/**
 * A place rows live, whatever realizes it.
 *
 * Documented: [sources](https://fougere.dev/docs/data/storage).
 */
export interface Source {
  storageFactory: StorageFactory;
  /** Brings the shape of what lives here up to date, and says what it could not. */
  migrate?(view: SourceView): Promise<void | string>;
  /** What `migrate` would create, READ and never written — one line per table or column. */
  pending?(view: SourceView): Promise<string[]>;
  /** Run `fn` as ONE unit of work, with a factory bound to it. */
  transacted?<R>(fn: (factory: StorageFactory) => Promise<R>): Promise<R>;
  /** What it refuses at the rows themselves. Absent leaves the judge alone with it. */
  enforces?: readonly Constraint[];
  /** The references its tables keep as they stand, `order.customerId`, and what each does of a deletion; absent, `enforces` is taken at its word. */
  references?(view: SourceView): Promise<ReadonlyMap<string, OnDelete>>;
  close?(): Promise<void>;
  /** What distinguishes it when a query is reported. */
  name?: string;
  /** An entity listed in `values:`, as this source holds it. */
  value?(entity: SchemaView, name: string): Promise<Record<string, unknown> | undefined>;
  /** Where that value is changed — a file, a variable; with a field, the place of that field. */
  valueAt?(entity: SchemaView, name: string, field?: string): string;
}

/** A source type: what its entry admits, and how a place is opened from one. */
export interface SourceType<Entry = any> {
  readonly format: Format<Entry>;
  /** Nothing is written there — which is why it never holds the rest. */
  readonly readOnly?: true;
  open(entry: Entry): Source;
  /** Refuses when what `open` needs is installed in none of these directories; opens nothing. */
  check?(directories: readonly string[]): void;
}

class SourceRegistry extends Registry<SourceType> {
  /** `open` is handed what `format` admitted, so the entry is typed by the format alone. */
  override register<Entry>(
    name: string,
    type: SourceType<Entry>,
    options?: RegisterOptions,
  ): void {
    super.register(name, type, options);
  }

  /** The place an entry stands for, once its type's format has judged it. */
  open(entry: { type?: string }, path: string): Source {
    const type = this.typeOf(entry, path);
    new ConfigEntry(path).judge(entry, type.format);

    try {
      return type.open(entry);
    } catch (cause) {
      if (cause instanceof BootError) throw cause;

      return new ConfigEntry(path).refuse(
        'source-unopened',
        `It could not be opened: ${FougereError.from(cause).message}`,
        cause,
      );
    }
  }

  /** Refuses an entry whose type nothing answers, or lacks what it opens with; reads none of its values, which the environment may hold. */
  check(entry: { type?: string }, path: string, directories: readonly string[]): void {
    this.typeOf(entry, path).check?.(directories);
  }

  /** The type an entry names, or the boot stops there. */
  typeOf(entry: { type?: string }, path: string): SourceType {
    if (entry.type !== undefined)
      return new ConfigEntry(`${path}.type`).named(this, entry.type);

    return new ConfigEntry(path).refuse(
      'source-type-missing',
      `It has no \`type\`. This process answers ${this.names.join(', ') || 'none — import an adapter'}.`,
    );
  }
}

export const Sources = new SourceRegistry(
  'source type',
  'import the adapter that provides it',
);
