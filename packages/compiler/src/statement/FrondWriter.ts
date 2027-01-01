import {
  nameOf,
  type Dependency,
  type Extended,
  type FrondDescriptor,
  type PresenterFieldMeta,
} from '@fougere/core/descriptor';
import { FrondConfigFile } from '@fougere/core/node';
import { lowerFirst } from '@fougere/schema';
import { ClassWriter } from './ClassWriter.js';
import type { Imports } from './Imports.js';

/** A class of a frond, whichever directory it sits in. */
interface ClassSource {
  asks: readonly Dependency[];
  extends?: Extended;
  filePath: string;
}

/** One frond as the `frond()` call an author writes. */
export class FrondWriter {
  constructor(
    private readonly frond: FrondDescriptor,
    private readonly imports: Imports,
  ) {}

  render(): string {
    const { frond, imports } = this;
    const config = new FrondConfigFile(frond.source.path).path;
    const scope = frond.source.package?.split('/')[0];
    const members = [
      this.list('entities', frond.entities, ({ filePath, entityClass, name }) => {
        const importName = imports.default(filePath, frond, entityClass);

        return name === lowerFirst(entityClass.name!)
          ? importName
          : `{ entity: ${importName}, name: ${JSON.stringify(name)} }`;
      }),
      this.list('handlers', frond.handlers, (handler) =>
        this.classText(handler, handler.ctor, () => ({
          surface: this.json(handler.surface),
          operations:
            handler.operations.size > 0
              ? this.writerOf(handler).operations(handler.operations, '      ')
              : undefined,
        })),
      ),
      this.list('presenters', frond.presenters, (presenter) =>
        this.classText(presenter, undefined, () => ({
          fieldMeta: this.fieldMeta(presenter),
        })),
      ),
      this.list('collectors', frond.collectors, (collector) =>
        this.classText(collector, undefined, () => ({
          errors:
            collector.errors && this.writerOf(collector).errorsByMethod(collector.errors),
        })),
      ),
      this.list('providers', frond.providers, (provider) =>
        this.classText(provider, provider.ctor, () => ({
          name: this.json(nameOf(provider)),
          abstract: this.json(provider.abstract),
          generics: this.json(provider.generics),
          implements: provider.implements?.length
            ? this.json(provider.implements)
            : undefined,
          answers: this.json(provider.answers),
          fieldMeta:
            provider.fieldMeta &&
            this.fieldMeta({
              fieldMeta: provider.fieldMeta,
              filePath: provider.filePath,
            }),
          errors:
            provider.errors && this.writerOf(provider).errorsByMethod(provider.errors),
        })),
      ),
      this.list('extensions', frond.extensions ?? [], ({ filePath, extension, name }) => {
        const importName = imports.default(filePath, frond);

        return typeof extension.name === 'string'
          ? importName
          : `{ ...${importName}, name: ${JSON.stringify(name)} }`;
      }),
      this.list(
        'seeds',
        frond.seeds,
        ({ entityName, filePath }) =>
          `{ entityName: ${JSON.stringify(entityName)}, data: ${imports.default(filePath, frond)} }`,
      ),
      config ? `config: ${imports.default(config, frond)}` : '',
      scope ? `scope: ${JSON.stringify(scope)}` : '',
      imports.files(frond),
    ];

    return `  frond(${JSON.stringify(frond.name)}, {\n    ${members.filter(Boolean).join(',\n    ')},\n  })`;
  }

  private list<Entry>(
    member: string,
    entries: readonly Entry[],
    write: (entry: Entry) => string,
  ): string {
    return entries.length > 0 ? `${member}: [${entries.map(write).join(', ')}]` : '';
  }

  /** A class alone when nothing is to be said of it, else with what it asks for and what the scan read. */
  private classText(
    entry: ClassSource,
    value: object | undefined,
    members: () => Record<string, string | undefined>,
  ): string {
    const ctor = this.imports.default(entry.filePath, this.frond, value);
    const writer = this.writerOf(entry);
    const parts = Object.entries({
      deps:
        entry.asks.length > 0
          ? `[${entry.asks.map((one) => writer.dependency(one)).join(', ')}]`
          : undefined,
      extends: entry.extends && writer.base(entry.extends),
      ...members(),
    }).flatMap(([member, text]) => (text === undefined ? [] : [`${member}: ${text}`]));

    return parts.length > 0 ? `{ ctor: ${ctor}, ${parts.join(', ')} }` : ctor;
  }

  private fieldMeta({
    fieldMeta,
    filePath,
  }: {
    fieldMeta: readonly PresenterFieldMeta[];
    filePath: string;
  }): string | undefined {
    const fields = fieldMeta.filter((meta) => Object.keys(meta).length > 1);

    return fields.length > 0
      ? `[${fields.map((meta) => this.writerOf({ filePath }).computedField(meta)).join(', ')}]`
      : undefined;
  }

  private writerOf({ filePath }: { filePath: string }): ClassWriter {
    return new ClassWriter(this.imports, filePath);
  }

  private json(value: unknown): string | undefined {
    return value === undefined ? undefined : JSON.stringify(value);
  }
}
