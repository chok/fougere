import { basename, join } from 'node:path';
import type { Conventions } from '@fougere/core';
import {
  addressOf, FrondConfigReading, getPresenterFields, isCollect, isExtension, isPresent, Key, keyOf, Term, viewIn, viewsOf,
  type CollectorEntry, type EntityEntry, type Extended, type ExtensionEntry, type FrondDescriptor, type HandlerEntry,
  type PresenterEntry, type ProviderEntry, type SeedEntry, type VocabularyEntry,
} from '@fougere/core/descriptor';
import { loadFrondConfig } from '@fougere/core/node';
import { ANONYMOUS_SCHEMA_NAME, lowerFirst, type SchemaView } from '@fougere/schema';
import { ComputedFields } from '../operation/ComputedFields.js';
import { HandlerOperations, type FrondContext } from '../operation/HandlerOperations.js';
import { Refusals } from '../operation/Refusals.js';
import { Asked } from '../source/Asked.js';
import { DoorAnswers } from '../source/DoorAnswers.js';
import { Heritage } from '../source/Heritage.js';
import { Implemented } from '../source/Implemented.js';
import type { ScannedClass } from '../source/ScannedClass.js';
import type { ScanRun } from '../source/ScanRun.js';
import { isSchema } from '../type/isSchema.js';

type Built = Pick<ProviderEntry, 'asks' | 'deps' | 'filePath'> & { extends?: Extended };

/** One frond, read from its directories: a file of each is one entry of what core boots from. */
export class FrondScan {
  constructor(
    private readonly name: string,
    private readonly source: FrondDescriptor['source'],
    private readonly conventions: Conventions,
    private readonly run: ScanRun,
  ) {}

  /** The terms its `vocabulary/` exports, loaded before an entity names one. */
  async vocabulary(): Promise<VocabularyEntry[]> {
    const read = await Promise.all((await this.files('vocabulary')).map(async (filePath) =>
      Object.entries(await this.run.modules.load(filePath))
        .flatMap(([name, term]) => (Term.is(term) ? [{ term: term as Term<unknown>, name, filePath }] : []))));

    return read.flat();
  }

  async read(): Promise<FrondDescriptor> {
    const { dirs } = this.conventions;
    const services = await Promise.all((await this.files('services')).map(async (filePath) => {
      const scanned = this.run.classIn(filePath);

      return { scanned, ctor: await scanned.load() };
    }));
    const built = <Entry>(is: (ctor: unknown) => boolean, read: (scanned: ScannedClass, ctor: ProviderEntry['ctor']) => Promise<Entry>) =>
      Promise.all(services.filter(({ ctor }) => is(ctor)).map(({ scanned, ctor }) => read(scanned, ctor)));

    const providers = await built((ctor) => !isCollect(ctor) && !isPresent(ctor), (scanned, ctor) => this.provider(scanned, ctor));
    const entities = await this.each('entities', (filePath) => this.entity(filePath));
    const extensions = await this.each('extensions', (filePath) => this.extension(filePath));
    const collectors = await built(isCollect, (scanned, ctor) => this.collector(scanned, ctor));

    const config = await loadFrondConfig(this.source.path);
    const context: FrondContext = {
      collected: new Set(collectors.map((collector) => collector.typeName)),
      statedInputs: new Set(Object.entries(config?.operations ?? {}).filter(([, { input }]) => input !== undefined).map(([address]) => address)),
    };
    const surfaces = [undefined, ...await this.run.directories(join(this.source.path, dirs.handlers))];
    const handlers: HandlerEntry[] = [];
    for (const surface of surfaces) {
      const files = await this.run.files(join(this.source.path, dirs.handlers, surface ?? ''));
      handlers.push(...await Promise.all(files.map((filePath) => this.handler(filePath, context, surface))));
    }

    const presenters = await built(isPresent, (scanned, ctor) => this.presenter(scanned, ctor));
    const seeds = await this.each('seeds', (filePath) => this.seed(filePath));
    const reading = new FrondConfigReading(config);
    reading.markExposed(entities, handlers);

    return {
      name: this.name,
      source: this.source,
      providers,
      entities,
      handlers,
      presenters,
      collectors,
      seeds,
      ...(extensions.length > 0 ? { extensions } : {}),
      ...reading.members(),
    };
  }

  private files(directory: keyof Conventions['dirs']): Promise<string[]> {
    return this.run.files(join(this.source.path, this.conventions.dirs[directory]));
  }

  /** The entry of each file of a directory, those that are none left out. */
  private async each<Entry>(directory: keyof Conventions['dirs'], read: (filePath: string) => Promise<Entry | undefined>): Promise<Entry[]> {
    return (await Promise.all((await this.files(directory)).map(read))).filter((entry) => entry !== undefined);
  }

  private async provider(scanned: ScannedClass, ctor: ProviderEntry['ctor']): Promise<ProviderEntry> {
    const built = await this.built(scanned);
    const { deps } = built;
    const implemented = Implemented.by(scanned);
    for (const port of implemented.filter((one) => one.isClass && !deps.includes(one.key))) this.sayNotUsed(ctor.name, port, scanned.filePath);

    const ports = [
      ...implemented.filter((one) => one.isClass || one.isPartial).map((one) => one.key),
      ...(built.extends ? [Key.of(...built.extends.map((one) => one.name) as [string, ...string[]])] : []),
    ];
    const links = ports.filter((port) => deps.includes(port));
    const answers = links.some((link) => link.includes('<')) ? new DoorAnswers(scanned).byMethod() : {};
    const generics = scanned.generics();

    return {
      name: ctor.name,
      ctor,
      ...built,
      ...(scanned.isAbstract() ? { abstract: true } : {}),
      ...(generics.length > 0 ? { generics } : {}),
      ...(links.length > 0 ? { implements: links } : {}),
      ...(Object.keys(answers).length > 0 ? { answers } : {}),
      ...(links.length > 0 ? this.errorsOf(scanned) : {}),
    };
  }

  private sayNotUsed(name: string, { key: port, isPartial }: Implemented, filePath: string): void {
    this.run.record({
      severity: 'warning',
      code: 'port-implemented-not-extended',
      filePath,
      subject: name,
      message: isPartial
        ? `${name} implements Partial<${port}> but takes no ${port}, so it stands in front of nothing. `
          + `To wrap it, take it: constructor(private inner: ${port}).`
        : `${name} implements ${port}, so it is not used for ${port}. Write \`class ${name} extends ${port}\`, `
          + `or take it — constructor(private inner: ${port}) — to stand in front of it.`,
    });
  }

  private async collector(scanned: ScannedClass, ctor: ProviderEntry['ctor']): Promise<CollectorEntry> {
    const built = await this.built(scanned);

    return { typeName: lowerFirst(this.subjectOf(built).name), ctor, ...built, ...this.errorsOf(scanned) };
  }

  private async presenter(scanned: ScannedClass, ctor: ProviderEntry['ctor']): Promise<PresenterEntry> {
    const built = await this.built(scanned);
    const target = this.subjectOf(built).name;
    const computed = await new ComputedFields(scanned).read();

    for (const { rows, meta: { name } } of computed) {
      if (rows && Array.isArray(rows.type)) continue;
      this.run.record({
        severity: 'blocking',
        code: 'presenter-field-not-page',
        filePath: scanned.filePath,
        subject: `${ctor.name}.${name}`,
        message: `${name}(${rows ? `${rows.name}: ${rows.raw}` : ''}) is a computed `
          + `field: it receives all the rows of a page and returns one value per row. Declare `
          + `${name}(${rows?.name ?? 'rows'}: ${target}[]) `
          + 'and return an array of the same length.',
      });
    }

    return { entityName: lowerFirst(target), ctor, fields: getPresenterFields(ctor), fieldMeta: computed.map(({ meta }) => meta), views: viewsOf(ctor), ...built };
  }

  private async handler(filePath: string, context: FrondContext, surface: string | undefined): Promise<HandlerEntry> {
    const scanned = this.run.classIn(filePath);
    const ctor = await scanned.load();
    const operations = await new HandlerOperations(scanned, ctor.name, context, this.run).read();
    const built = await this.built(scanned);

    return {
      name: lowerFirst(ctor.name),
      address: addressOf(ctor.name),
      ctor,
      operations,
      ...built,
      outputOverride: (built.extends && viewIn(built.extends)) as unknown as SchemaView | undefined,
      surface,
    };
  }

  private async entity(filePath: string): Promise<EntityEntry | undefined> {
    const entityClass = await this.run.defaultOf(filePath);
    if (typeof entityClass !== 'function' || !isSchema(entityClass)) return undefined;
    const isNamed = entityClass.name && entityClass.name !== ANONYMOUS_SCHEMA_NAME;

    return { name: lowerFirst(isNamed ? entityClass.name! : this.fileNameOf(filePath)), entityClass, filePath };
  }

  /** A module stating `up`, `down` or `state`. */
  private async extension(filePath: string): Promise<ExtensionEntry | undefined> {
    const extension = await this.run.defaultOf(filePath);
    if (typeof extension !== 'object' || extension === null || !isExtension(extension)) return undefined;

    return { name: typeof extension.name === 'string' ? extension.name : this.fileNameOf(filePath), extension, filePath };
  }

  private async seed(filePath: string): Promise<SeedEntry | undefined> {
    const data = await this.run.defaultOf(filePath);
    if (!Array.isArray(data) && typeof data !== 'function') return undefined;

    return { entityName: lowerFirst(this.fileNameOf(filePath).replace(/\.seed$/, '')), data: data as SeedEntry['data'], filePath };
  }

  /** What a class asks for, and what it is built on. */
  private async built(scanned: ScannedClass): Promise<Built> {
    const extended = await new Heritage(scanned).extended();
    const asks = await new Asked(scanned).dependencies();

    return { asks, deps: asks.map(keyOf), ...(extended ? { extends: extended } : {}), filePath: scanned.filePath };
  }

  /** What a collector or a presenter is built on it for. */
  private subjectOf({ extends: extended, filePath }: Built): Extended[number] {
    const [, subject] = extended ?? [];
    if (!subject) throw new Error(`${filePath}: what this class is built on it for is not a class its file exports.`);

    return subject;
  }

  /** What each method of a class refuses, by the method's name. */
  private errorsOf(scanned: ScannedClass): Pick<CollectorEntry, 'errors'> {
    const refusals = Refusals.in(scanned.program);
    const errors = scanned.ownMethods().map((method) => [method.name.getText(), refusals.of(method)] as const).filter(([, refused]) => refused.length > 0);

    return errors.length > 0 ? { errors: Object.fromEntries(errors.sort()) } : {};
  }

  private fileNameOf(filePath: string): string {
    return basename(filePath).replace(/\.[^.]+$/, '');
  }
}
