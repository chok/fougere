import { lowerFirst, type SchemaView } from '@fougere/schema';
import { Conventions } from '../config/Conventions.js';
import type { CollectorEntry } from '../descriptor/CollectorEntry.js';
import type { EntityEntry } from '../descriptor/EntityEntry.js';
import type { ExtensionEntry } from '../descriptor/ExtensionEntry.js';
import { FrondConfigReading } from '../descriptor/FrondConfigReading.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import type { PresenterEntry } from '../descriptor/PresenterEntry.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import type { SeedEntry } from '../descriptor/SeedEntry.js';
import { AppClass } from '../prefab/AppClass.js';
import { Key } from '../wire/Key.js';
import type { OperationContract } from '../wire/OperationContract.js';
import { WrittenClass } from './WrittenClass.js';
import type { DeclaredHandler } from './DeclaredHandler.js';
import type { DeclaredOperation } from './DeclaredOperation.js';
import type { FrondDeclaration } from './FrondDeclaration.js';
import { WrittenOperation } from './WrittenOperation.js';

/** A frond written by hand, read into the descriptor a boot is made of. */
export class WrittenFrond {
  private readonly files: ReadonlyMap<unknown, string>;

  constructor(
    private readonly name: string,
    private readonly declared: FrondDeclaration,
  ) {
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
      source: {
        path: '',
        package: `${declared.scope ?? Conventions.default.scope}/${this.name}`,
      },
      ...config.members(),
      ...this.statedMembers(),
      entities,
      handlers,
      presenters: this.presenters(),
      collectors: this.collectors(),
      providers: this.providers(),
      seeds: this.seeds(),
      ...(declared.extensions
        ? { extensions: this.extensions(declared.extensions) }
        : {}),
    };
  }

  private entities(): EntityEntry[] {
    return (this.declared.entities ?? []).map((declared) => {
      const isNamed = typeof declared === 'object' && 'entity' in declared;
      const entityClass: SchemaView = isNamed ? declared.entity : declared;

      return {
        name: isNamed ? declared.name : lowerFirst(entityClass.name),
        entityClass,
        filePath: this.fileOf(entityClass),
        exposed: true,
      };
    });
  }

  private handlers(): HandlerEntry[] {
    return (this.declared.handlers ?? []).map((declared) => {
      const handler = new WrittenClass<DeclaredHandler>(declared);
      const {
        ctor,
        declared: { surface },
      } = handler;
      const address = Key.address(ctor.name);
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

  private operations({
    declared: { operations = {} },
  }: WrittenClass<DeclaredHandler>): Map<string, OperationContract> {
    const collected = new Set(
      (this.declared.collectors ?? []).map((declared) =>
        this.collectedBy(new WrittenClass(declared)),
      ),
    );
    const entries: [string, OperationContract | DeclaredOperation][] =
      operations instanceof Map ? [...operations] : Object.entries(operations);

    return new Map(
      entries.map(
        ([name, operation]) =>
          [
            name,
            'params' in operation
              ? new WrittenOperation(name, operation, collected).contract()
              : operation,
          ] as const,
      ),
    );
  }

  private presenters(): PresenterEntry[] {
    return (this.declared.presenters ?? []).map((declared) => {
      const presenter = new WrittenClass(declared);
      const { ctor } = presenter;
      const { fieldMeta = [] } = presenter.declared;
      const presenterClass = new AppClass({ ctor, fieldMeta });

      return {
        entityName: lowerFirst(presenter.subject('Present').name),
        ctor,
        fields: presenterClass.fields,
        fieldMeta: [
          ...fieldMeta,
          ...presenterClass.fields
            .filter((name) => !fieldMeta.some((meta) => meta.name === name))
            .map((name) => ({ name })),
        ],
        ...presenter.asked(),
        filePath: this.fileOf(ctor),
      };
    });
  }

  private collectors(): CollectorEntry[] {
    return (this.declared.collectors ?? []).map((declared) => {
      const collector = new WrittenClass(declared);
      const { errors } = collector.declared;

      return {
        typeName: this.collectedBy(collector),
        ctor: collector.ctor,
        ...collector.asked(),
        filePath: this.fileOf(collector.ctor),
        ...(errors ? { errors } : {}),
      };
    });
  }

  private collectedBy(collector: Pick<WrittenClass<DeclaredHandler>, 'subject'>): string {
    return lowerFirst(collector.subject('Collect').name);
  }

  private providers(): ProviderEntry[] {
    return (this.declared.providers ?? []).map((declared) => {
      const provider = new WrittenClass(declared);
      const {
        name,
        abstract,
        generics,
        implements: ports,
        answers,
        errors,
        fieldMeta,
      } = provider.declared;

      return {
        ...(name ? { name } : {}),
        ctor: provider.ctor,
        ...provider.asked(),
        filePath: this.fileOf(provider.ctor),
        ...(abstract ? { abstract } : {}),
        ...(generics?.length ? { generics } : {}),
        ...(ports?.length ? { implements: ports } : {}),
        ...(answers ? { answers } : {}),
        ...(fieldMeta ? { fieldMeta } : {}),
        ...(errors ? { errors } : {}),
      };
    });
  }

  private seeds(): SeedEntry[] {
    return (this.declared.seeds ?? []).map(({ entityName, data }) => ({
      entityName,
      data,
      filePath: this.fileOf(data),
    }));
  }

  private extensions(
    declared: NonNullable<FrondDeclaration['extensions']>,
  ): ExtensionEntry[] {
    return declared.map((extension) => ({
      name: extension.name,
      extension,
      filePath: this.fileOf(extension),
    }));
  }

  /** The members a descriptor takes as they are written, absent when they are not. */
  private statedMembers(): Pick<
    FrondDescriptor,
    'operationsOverrides' | 'protocols' | 'ports' | 'surfaces'
  > {
    const { operationsOverrides, protocols, ports, surfaces } = this.declared;

    return {
      ...(operationsOverrides ? { operationsOverrides } : {}),
      ...(protocols ? { protocols } : {}),
      ...(ports ? { ports } : {}),
      ...(surfaces ? { surfaces } : {}),
    };
  }

  private fileOf(value: unknown): string {
    return this.files.get(value) ?? '';
  }
}
