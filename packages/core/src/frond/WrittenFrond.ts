import { lowerFirst, type SchemaView } from '@fougere/schema';
import { DEFAULT_CONVENTIONS } from '../config/Conventions.js';
import type { CollectorEntry } from '../descriptor/CollectorEntry.js';
import type { EntityEntry } from '../descriptor/EntityEntry.js';
import type { ExtensionEntry } from '../descriptor/ExtensionEntry.js';
import { FrondConfigReading } from '../descriptor/FrondConfigReading.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import type { PresenterEntry } from '../descriptor/PresenterEntry.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import type { SeedEntry } from '../descriptor/SeedEntry.js';
import { getPresenterFields } from '../prefab/presenter.js';
import { addressOf } from '../wire/Facade.js';
import type { OperationContract } from '../wire/OperationContract.js';
import { DeclaredClass } from './DeclaredClass.js';
import type { DeclaredHandler } from './DeclaredHandler.js';
import type { DeclaredOperation } from './DeclaredOperation.js';
import type { FrondDeclaration } from './FrondDeclaration.js';
import { WrittenOperation } from './WrittenOperation.js';

/** A frond written by hand, read into the descriptor a boot is made of. */
export class WrittenFrond {
  private readonly files: ReadonlyMap<unknown, string>;

  constructor(private readonly name: string, private readonly declared: FrondDeclaration) {
    this.files = new Map(declared.files ?? []);
  }

  descriptor(): FrondDescriptor {
    const { declared } = this;
    const entities = this.entities();
    const handlers = this.handlers();
    const config = new FrondConfigReading(declared.config);
    if (declared.config) config.markExposed(entities, handlers);

    return {
      name: this.name,
      source: { path: '', package: `${declared.scope ?? DEFAULT_CONVENTIONS.scope}/${this.name}` },
      ...config.members(),
      ...this.declaredMembers('operationsOverrides', 'protocols', 'ports', 'surfaces'),
      entities,
      handlers,
      presenters: this.presenters(),
      collectors: this.collectors(),
      providers: this.providers(),
      seeds: this.seeds(),
      ...(declared.extensions ? { extensions: this.extensions(declared.extensions) } : {}),
    };
  }

  private entities(): EntityEntry[] {
    return (this.declared.entities ?? []).map((declared) => {
      const isNamed = typeof declared === 'object' && 'entity' in declared;
      const entityClass: SchemaView = isNamed ? declared.entity : declared as SchemaView;

      return { name: isNamed ? declared.name : lowerFirst(entityClass.name), entityClass, filePath: this.fileOf(entityClass), exposed: true };
    });
  }

  private handlers(): HandlerEntry[] {
    return (this.declared.handlers ?? []).map((declared) => {
      const handler = new DeclaredClass<DeclaredHandler>(declared as DeclaredHandler);
      const { ctor, written: { surface } } = handler;
      const address = addressOf(ctor.name);
      const view = handler.view();

      return {
        name: ctor.name,
        address,
        ctor,
        entityName: address,
        operations: this.operations(handler),
        ...handler.asked(),
        filePath: this.fileOf(ctor),
        exposed: true,
        ...(surface ? { surface } : {}),
        ...(view ? { outputOverride: view } : {}),
      };
    });
  }

  private operations({ written: { operations = {} } }: DeclaredClass<DeclaredHandler>): Map<string, OperationContract> {
    const collected = new Set((this.declared.collectors ?? []).map((declared) => this.collectedBy(new DeclaredClass(declared))));
    const entries: [string, OperationContract | DeclaredOperation][] = operations instanceof Map ? [...operations] : Object.entries(operations);

    return new Map(entries.map(([name, operation]) =>
      [name, 'params' in operation ? new WrittenOperation(name, operation, collected).contract() : operation as OperationContract] as const));
  }

  private presenters(): PresenterEntry[] {
    return (this.declared.presenters ?? []).map((declared) => {
      const presenter = new DeclaredClass(declared);
      const { ctor } = presenter;
      const { fieldMeta = [] } = presenter.written as { fieldMeta?: PresenterEntry['fieldMeta'] };
      const fields = getPresenterFields(ctor);

      return {
        entityName: lowerFirst(presenter.subject('Present').name),
        ctor,
        fields,
        fieldMeta: fields.map((name) => fieldMeta.find((meta) => meta.name === name) ?? { name }),
        ...presenter.asked(),
        filePath: this.fileOf(ctor),
      };
    });
  }

  private collectors(): CollectorEntry[] {
    return (this.declared.collectors ?? []).map((declared) => {
      const collector = new DeclaredClass(declared);
      const { errors } = collector.written as Pick<CollectorEntry, 'errors'>;

      return {
        typeName: this.collectedBy(collector),
        ctor: collector.ctor,
        ...collector.asked(),
        filePath: this.fileOf(collector.ctor),
        ...(errors ? { errors } : {}),
      };
    });
  }

  private collectedBy(collector: Pick<DeclaredClass<DeclaredHandler>, 'subject'>): string {
    return lowerFirst(collector.subject('Collect').name);
  }

  private providers(): ProviderEntry[] {
    return (this.declared.providers ?? []).map((declared) => {
      const provider = new DeclaredClass(declared);
      const { name, abstract, generics, implements: ports, answers, errors } = provider.written;

      return {
        ...(name ? { name } : {}),
        ctor: provider.ctor,
        ...provider.asked(),
        filePath: this.fileOf(provider.ctor),
        ...(abstract ? { abstract } : {}),
        ...(generics?.length ? { generics } : {}),
        ...(ports?.length ? { implements: ports } : {}),
        ...(answers ? { answers } : {}),
        ...(errors ? { errors } : {}),
      };
    });
  }

  private seeds(): SeedEntry[] {
    return (this.declared.seeds ?? []).map(({ entityName, data }) => ({ entityName, data, filePath: this.fileOf(data) }));
  }

  private extensions(declared: NonNullable<FrondDeclaration['extensions']>): ExtensionEntry[] {
    return declared.map((extension) => ({ name: extension.name, extension, filePath: this.fileOf(extension) }));
  }

  /** The members a descriptor takes as they are written, absent when they are not. */
  private declaredMembers<K extends keyof FrondDeclaration & keyof FrondDescriptor>(...members: K[]): Pick<FrondDescriptor, K> {
    return Object.fromEntries(members
      .filter((member) => this.declared[member])
      .map((member) => [member, this.declared[member]])) as unknown as Pick<FrondDescriptor, K>;
  }

  /** The file a value is declared in, empty when nothing says. */
  private fileOf(value: unknown): string {
    return this.files.get(value) ?? '';
  }
}
