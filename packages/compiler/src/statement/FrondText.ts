import { nameOf, type Dependency, type Extended, type FrondDescriptor, type PresenterEntry } from '@fougere/core/descriptor';
import { frondConfigFileIn } from '@fougere/core/node';
import { lowerFirst } from '@fougere/schema';
import { FileText } from './FileText.js';
import type { Imports } from './Imports.js';

/** A class of a frond, whichever directory it sits in. */
interface Written {
  asks: readonly Dependency[];
  extends?: Extended;
  filePath: string;
}

/** One frond as the `frond()` call an author writes. */
export class FrondText {
  constructor(private readonly frond: FrondDescriptor, private readonly imports: Imports) {}

  render(): string {
    const { frond, imports } = this;
    const config = frondConfigFileIn(frond.source.path);
    const scope = (frond.source.package as string | undefined)?.split('/')[0];
    const members = [
      this.list('entities', frond.entities, ({ filePath, entityClass, name }) => {
        const imported = imports.default(filePath, frond, entityClass);

        return name === lowerFirst(entityClass.name!) ? imported : `{ entity: ${imported}, name: ${JSON.stringify(name)} }`;
      }),
      this.list('handlers', frond.handlers, (handler) => this.written(handler, handler.ctor, () => ({
        surface: this.json(handler.surface),
        operations: handler.operations.size > 0 ? this.textOf(handler).operations(handler.operations, '      ') : undefined,
      }))),
      this.list('presenters', frond.presenters, (presenter) => this.written(presenter, undefined, () => ({ fieldMeta: this.fieldMeta(presenter) }))),
      this.list('collectors', frond.collectors, (collector) => this.written(collector, undefined, () => ({ errors: this.json(collector.errors) }))),
      this.list('providers', frond.providers, (provider) => this.written(provider, provider.ctor, () => ({
        name: this.json(nameOf(provider)),
        abstract: this.json(provider.abstract),
        generics: this.json(provider.generics),
        implements: provider.implements?.length ? this.json(provider.implements) : undefined,
        answers: this.json(provider.answers),
        errors: this.json(provider.errors),
      }))),
      this.list('extensions', frond.extensions ?? [], ({ filePath, extension, name }) => {
        const imported = imports.default(filePath, frond);

        return typeof extension.name === 'string' ? imported : `{ ...${imported}, name: ${JSON.stringify(name)} }`;
      }),
      this.list('seeds', frond.seeds, ({ entityName, filePath }) => `{ entityName: ${JSON.stringify(entityName)}, data: ${imports.default(filePath, frond)} }`),
      config ? `config: ${imports.default(config, frond)}` : '',
      scope ? `scope: ${JSON.stringify(scope)}` : '',
      imports.files(frond),
    ];

    return `  frond(${JSON.stringify(frond.name)}, {\n    ${members.filter(Boolean).join(',\n    ')},\n  })`;
  }

  private list<Entry>(member: string, entries: readonly Entry[], write: (entry: Entry) => string): string {
    return entries.length > 0 ? `${member}: [${entries.map(write).join(', ')}]` : '';
  }

  /** A class alone when nothing is to be said of it, else with what it asks for and what the scan read. */
  private written(entry: Written, value: object | undefined, said: () => Record<string, string | undefined>): string {
    const ctor = this.imports.default(entry.filePath, this.frond, value);
    const text = this.textOf(entry);
    const parts = Object.entries({
      deps: entry.asks.length > 0 ? `[${entry.asks.map((one) => text.dependency(one)).join(', ')}]` : undefined,
      extends: entry.extends && text.extended(entry.extends),
      ...said(),
    }).flatMap(([member, written]) => (written === undefined ? [] : [`${member}: ${written}`]));

    return parts.length > 0 ? `{ ctor: ${ctor}, ${parts.join(', ')} }` : ctor;
  }

  private fieldMeta(presenter: PresenterEntry): string | undefined {
    const typed = presenter.fieldMeta.filter((meta) => Object.keys(meta).length > 1).map(({ params = {}, ...meta }) => {
      const members = Object.entries(meta).filter(([, value]) => value !== undefined).map(([member, value]) => `${member}: ${JSON.stringify(value)}`);
      const asked = Object.keys(params).length > 0 ? [`params: ${this.textOf(presenter).params(params)}`] : [];

      return `{ ${[...members, ...asked].join(', ')} }`;
    });

    return typed.length > 0 ? `[${typed.join(', ')}]` : undefined;
  }

  private textOf({ filePath }: { filePath: string }): FileText {
    return new FileText(this.imports, filePath);
  }

  private json(value: unknown): string | undefined {
    return value === undefined ? undefined : JSON.stringify(value);
  }
}
