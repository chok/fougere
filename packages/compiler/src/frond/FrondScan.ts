import { basename, join } from 'node:path';
import type { Conventions } from '@fougere/core';
import {
  Key,
  AppClass,
  FrondConfigReading,
  isExtension,
  Term,
  type CollectorEntry,
  type EntityEntry,
  type Extended,
  type ExtensionEntry,
  type FrondDescriptor,
  type HandlerEntry,
  type PresenterEntry,
  type PresenterFieldMeta,
  type ProviderEntry,
  type SeedEntry,
  type VocabularyEntry,
} from '@fougere/core/descriptor';
import { FrondConfigFile } from '@fougere/core/node';
import { ANONYMOUS_SCHEMA_NAME, lowerFirst } from '@fougere/schema';
import { ComputedFields, type ComputedField } from '../operation/ComputedFields.js';
import { HandlerOperations, type FrondContext } from '../operation/HandlerOperations.js';
import { Refusals } from '../operation/Refusals.js';
import { ConstructorDependencies } from '../source/ConstructorDependencies.js';
import { DoorResponses } from '../source/DoorResponses.js';
import { Heritage } from '../source/Heritage.js';
import { ImplementedPort } from '../source/ImplementedPort.js';
import type { ScannedClass } from '../source/ScannedClass.js';
import type { ScanContext } from '../source/ScanContext.js';
import { isSchema } from '../type/isSchema.js';

type ClassSource = Pick<ProviderEntry, 'asks' | 'deps' | 'filePath'> & {
  extends?: Extended;
};

/** One frond, read from its directories: a file of each is one entry of what core boots from. */
export class FrondScan {
  constructor(
    private readonly name: string,
    private readonly source: FrondDescriptor['source'],
    private readonly conventions: Conventions,
    private readonly context: ScanContext,
  ) {}

  /** What its `vocabulary/` exports, loaded before an entity names a word of it. */
  async vocabulary(): Promise<VocabularyEntry[]> {
    const read = await Promise.all(
      (await this.files('vocabulary')).map(async (filePath) =>
        Object.entries(await this.context.modules.load(filePath)).map(([name, term]) => ({
          term,
          name,
          filePath,
        })),
      ),
    );
    for (const { term, name, filePath } of read.flat())
      if (term === undefined) this.refuseEmptyExport(name, filePath);

    return read
      .flat()
      .filter((entry): entry is VocabularyEntry => entry.term instanceof Term);
  }

  /** `export const slug = StringFormats.register(…)`: the word is there while the sources are read, and missing once built. */
  private refuseEmptyExport(name: string, filePath: string): void {
    this.context.record({
      severity: 'blocking',
      code: 'term-empty',
      filePath,
      subject: name,
      message: `${name} is exported and holds nothing, so what it adds would be missing in production. Write term() where it says register().`,
    });
  }

  async read(): Promise<FrondDescriptor> {
    const { dirs } = this.conventions;
    const services = await Promise.all(
      (await this.files('services')).map(async (filePath) => {
        const scanned = this.context.classIn(filePath);

        return { scanned, ctor: await scanned.load() };
      }),
    );
    const readServices = <Entry>(
      is: (one: AppClass) => boolean,
      read: (scanned: ScannedClass, ctor: ProviderEntry['ctor']) => Promise<Entry>,
    ) =>
      Promise.all(
        services
          .filter(({ ctor }) => is(new AppClass({ ctor })))
          .map(({ scanned, ctor }) => read(scanned, ctor)),
      );

    const providers = await readServices(
      (one) => !one.isCollector() && !one.isPresenter(),
      (scanned, ctor) => this.provider(scanned, ctor),
    );
    const entities = await this.readEach('entities', (filePath) => this.entity(filePath));
    const extensions = await this.readEach('extensions', (filePath) =>
      this.extension(filePath),
    );
    const collectors = await readServices(
      (one) => one.isCollector(),
      (scanned, ctor) => this.collector(scanned, ctor),
    );

    const config = await new FrondConfigFile(this.source.path).load();
    const context: FrondContext = {
      collectorTypes: new Set(collectors.map((collector) => collector.typeName)),
      configuredInputs: new Set(
        Object.entries(config?.operations ?? {})
          .filter(([, { input }]) => input !== undefined)
          .map(([address]) => address),
      ),
    };
    const surfaces = [
      undefined,
      ...(await this.context.directories(join(this.source.path, dirs.handlers))),
    ];
    const handlers: HandlerEntry[] = [];
    for (const surface of surfaces) {
      const files = await this.context.files(
        join(this.source.path, dirs.handlers, surface ?? ''),
      );
      handlers.push(
        ...(await Promise.all(
          files.map((filePath) => this.handler(filePath, context, surface)),
        )),
      );
    }

    const presenters = await readServices(
      (one) => one.isPresenter(),
      (scanned, ctor) => this.presenter(scanned, ctor),
    );
    const seeds = await this.readEach('seeds', (filePath) => this.seed(filePath));
    const configReading = new FrondConfigReading(config);
    configReading.markExposed(entities, handlers);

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
      ...configReading.members(),
    };
  }

  private files(directory: keyof Conventions['dirs']): Promise<string[]> {
    return this.context.files(join(this.source.path, this.conventions.dirs[directory]));
  }

  /** The entry of each file of a directory, those that are none left out. */
  private async readEach<Entry>(
    directory: keyof Conventions['dirs'],
    read: (filePath: string) => Promise<Entry | undefined>,
  ): Promise<Entry[]> {
    return (await Promise.all((await this.files(directory)).map(read))).filter(
      (entry) => entry !== undefined,
    );
  }

  private async provider(
    scanned: ScannedClass,
    ctor: ProviderEntry['ctor'],
  ): Promise<ProviderEntry> {
    const classSource = await this.classSource(scanned);
    const { deps } = classSource;
    const implementedPorts = ImplementedPort.in(scanned);
    for (const port of implementedPorts.filter(
      (one) => one.isClass && !deps.includes(one.key),
    ))
      this.warnUnusedPort(ctor.name, port, scanned.filePath);

    const ports = [
      ...implementedPorts
        .filter((one) => one.isClass || one.isPartial)
        .map((one) => one.key),
      ...(classSource.extends
        ? [
            Key.join(
              ...(classSource.extends.map((one) => one.name) as [string, ...string[]]),
            ),
          ]
        : []),
    ];
    const wrapped = ports.filter((port) => deps.includes(port));
    const answers = wrapped.some((port) => port.includes('<'))
      ? new DoorResponses(scanned).byMethod()
      : {};
    const generics = scanned.generics();
    const presented = wrapped
      .map((port) => new Key(port).presentedEntity())
      .find((entity) => entity !== undefined);

    return {
      name: ctor.name,
      ctor,
      ...classSource,
      ...(scanned.isAbstract() ? { abstract: true } : {}),
      ...(generics.length > 0 ? { generics } : {}),
      ...(wrapped.length > 0 ? { implements: wrapped } : {}),
      ...(Object.keys(answers).length > 0 ? { answers } : {}),
      ...(presented
        ? { fieldMeta: await this.computedFields(scanned, ctor.name, presented) }
        : {}),
      ...(wrapped.length > 0 ? await this.errorsOf(scanned) : {}),
    };
  }

  private warnUnusedPort(
    name: string,
    { key: port, isPartial }: ImplementedPort,
    filePath: string,
  ): void {
    this.context.record({
      severity: 'warning',
      code: 'port-implemented-not-extended',
      filePath,
      subject: name,
      message: isPartial
        ? `${name} implements Partial<${port}> but takes no ${port}, so it stands in front of nothing. ` +
          `To wrap it, take it: constructor(private inner: ${port}).`
        : `${name} implements ${port}, so it is not used for ${port}. Write \`class ${name} extends ${port}\`, ` +
          `or take it — constructor(private inner: ${port}) — to stand in front of it.`,
    });
  }

  private async collector(
    scanned: ScannedClass,
    ctor: ProviderEntry['ctor'],
  ): Promise<CollectorEntry> {
    const classSource = await this.classSource(scanned);

    return {
      typeName: lowerFirst(this.subjectOf(classSource).name),
      ctor,
      ...classSource,
      ...(await this.errorsOf(scanned)),
    };
  }

  private async presenter(
    scanned: ScannedClass,
    ctor: ProviderEntry['ctor'],
  ): Promise<PresenterEntry> {
    const classSource = await this.classSource(scanned);
    const target = this.subjectOf(classSource).name;
    const fieldMeta = await this.computedFields(scanned, ctor.name, target);

    return {
      entityName: lowerFirst(target),
      ctor,
      fields: new AppClass({ ctor, fieldMeta }).fields,
      fieldMeta,
      ...classSource,
    };
  }

  /** What each method of a presenter computes, a wrapper in front of one included. */
  private async computedFields(
    scanned: ScannedClass,
    className: string,
    target: string,
  ): Promise<PresenterFieldMeta[]> {
    const { computed, privateNames } = await new ComputedFields(scanned).read();
    for (const field of computed) {
      this.refuseNoPage(field, scanned.filePath, className, target);
      this.refuseHidden(field, scanned.filePath, className);
    }

    return [
      ...computed.map(({ meta }) => meta),
      ...privateNames.map((name) => ({ name, isPrivate: true as const })),
    ];
  }

  private refuseNoPage(
    { rows, meta: { name } }: ComputedField,
    filePath: string,
    className: string,
    target: string,
  ): void {
    if (rows && Array.isArray(rows.type)) return;
    this.context.record({
      severity: 'blocking',
      code: 'presenter-field-not-page',
      filePath,
      subject: `${className}.${name}`,
      message:
        `${name}(${rows ? `${rows.name}: ${rows.raw}` : ''}) is a computed ` +
        `field: it receives all the rows of a page and returns one value per row. Declare ` +
        `${name}(${rows?.name ?? 'rows'}: ${target}[]) ` +
        'and return an array of the same length.',
    });
  }

  private refuseHidden(
    { hiding, meta: { name } }: ComputedField,
    filePath: string,
    className: string,
  ): void {
    if (hiding.length === 0) return;
    this.context.record({
      severity: 'blocking',
      code: 'answer-unmasked',
      filePath,
      subject: `${className}.${name}`,
      message:
        `${className}.${name} answers ${hiding.join(', ')} in a type Fougere cannot read: ` +
        `a field ${hiding[0]} keeps from its callers would go out. Answer the entity, a view of it, or a plain object type.`,
    });
  }

  private async handler(
    filePath: string,
    context: FrondContext,
    surface: string | undefined,
  ): Promise<HandlerEntry> {
    const scanned = this.context.classIn(filePath);
    const ctor = await scanned.load();
    const operations = await new HandlerOperations(
      scanned,
      ctor.name,
      context,
      this.context,
    ).read();
    const classSource = await this.classSource(scanned);

    return {
      name: lowerFirst(ctor.name),
      address: Key.address(ctor.name),
      ctor,
      operations,
      ...classSource,
      outputOverride: new AppClass({ ctor, extends: classSource.extends }).view,
      surface,
    };
  }

  private async entity(filePath: string): Promise<EntityEntry | undefined> {
    const entityClass = await this.context.defaultOf(filePath);
    if (typeof entityClass !== 'function' || !isSchema(entityClass)) return undefined;
    const hasName = entityClass.name && entityClass.name !== ANONYMOUS_SCHEMA_NAME;

    return {
      name: lowerFirst(hasName ? entityClass.name! : this.fileNameOf(filePath)),
      entityClass,
      filePath,
    };
  }

  /** A module stating `up`, `down` or `state`. */
  private async extension(filePath: string): Promise<ExtensionEntry | undefined> {
    const extension = await this.context.defaultOf(filePath);
    if (typeof extension !== 'object' || extension === null || !isExtension(extension))
      return undefined;

    return {
      name:
        typeof extension.name === 'string' ? extension.name : this.fileNameOf(filePath),
      extension,
      filePath,
    };
  }

  private async seed(filePath: string): Promise<SeedEntry | undefined> {
    const data = await this.context.defaultOf(filePath);
    if (!Array.isArray(data) && typeof data !== 'function') return undefined;

    return {
      entityName: lowerFirst(this.fileNameOf(filePath).replace(/\.seed$/, '')),
      data: data as SeedEntry['data'],
      filePath,
    };
  }

  /** What a class asks for, and what it is built on. */
  private async classSource(scanned: ScannedClass): Promise<ClassSource> {
    const genericBase = await new Heritage(scanned).genericBase();
    const asks = await new ConstructorDependencies(scanned).read();

    return {
      asks,
      deps: asks.map((dependency) => Key.fromDependency(dependency)),
      ...(genericBase ? { extends: genericBase } : {}),
      filePath: scanned.filePath,
    };
  }

  /** What a collector or a presenter is built on it for. */
  private subjectOf({ extends: genericBase, filePath }: ClassSource): Extended[number] {
    const [, subject] = genericBase ?? [];
    if (!subject)
      throw new Error(
        `${filePath}: what this class is built on it for is not a class its file exports.`,
      );

    return subject;
  }

  /** What each method of a class refuses, by the method's name. */
  private async errorsOf(scanned: ScannedClass): Promise<Pick<CollectorEntry, 'errors'>> {
    const refusals = Refusals.in(scanned.program);
    const read = await Promise.all(
      scanned
        .ownMethods()
        .map(
          async (method) =>
            [
              method.name.getText(),
              await refusals.thrownBy(method, this.context.errorClasses),
            ] as const,
        ),
    );
    const errors = read.filter(([, refused]) => refused.length > 0);

    return errors.length > 0 ? { errors: Object.fromEntries(errors.sort()) } : {};
  }

  private fileNameOf(filePath: string): string {
    return basename(filePath).replace(/\.[^.]+$/, '');
  }
}
