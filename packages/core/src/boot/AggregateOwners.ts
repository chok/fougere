import type { Findings } from '../Findings.js';
import { Key } from '../wire/Key.js';
import { lowerFirst, upperFirst } from '@fougere/schema';
import type { Frond } from '../descriptor/Frond.js';
import { nameOf } from '../descriptor/FrondDescriptor.js';
import type { Subject } from '../descriptor/Subject.js';
import { AppClass } from '../prefab/AppClass.js';

type Declared = Pick<Subject, 'ctor' | 'deps' | 'filePath' | 'extends'>;

/** The entities a frond's aggregates own, and who may reach their rows. */
export class AggregateOwners {
  private readonly byEntity = new Map<string, string>();

  constructor(
    private readonly frond: Pick<Frond, 'name' | 'providers' | 'classes'>,
    private readonly findings: Findings,
  ) {
    const conflictingEntities = new Set<string>();
    for (const { provider, entity } of this.ownedByAggregates()) {
      const first = this.byEntity.get(entity);
      if (first && first !== provider.ctor.name) {
        conflictingEntities.add(entity);
        this.refuse(
          'entity-owned-twice',
          provider.filePath,
          entity,
          `${entity} is in both ${first} and ${provider.ctor.name}. Keep it in one.`,
        );
        continue;
      }
      this.byEntity.set(entity, provider.ctor.name);
    }
    for (const entity of conflictingEntities) this.byEntity.delete(entity);
  }

  ownerOf(entity: string): string | undefined {
    return this.byEntity.get(entity);
  }

  /** One name, one file: two providers under one key and the second silently replaces the first. */
  refuseSharedNames(): void {
    const declared = new Map<string, string>();
    for (const provider of this.frond.providers) {
      const name = nameOf(provider);
      const first = declared.get(name);
      if (first !== undefined) {
        this.refuse(
          'provider-name-taken',
          provider.filePath,
          name,
          `Two classes are named ${name}, here and in ${first}. Rename one.`,
        );
      }
      declared.set(name, provider.filePath);
    }
  }

  /** Refuses a class asking for rows it does not keep. */
  refuseStorageReached(isStored: (entity: string) => boolean): void {
    for (const declared of this.frond.classes) {
      for (const dependency of declared.deps) this.judge(declared, dependency, isStored);
    }
  }

  private judge(
    declared: Declared,
    dependency: string,
    isStored: (entity: string) => boolean,
  ): void {
    const asked =
      new Key(dependency).transacted() ??
      [new Key(dependency).entityOf('Repository')].filter(
        (entity) => entity !== undefined,
      );
    if (asked.length > 0) {
      for (const entity of asked.map(lowerFirst).filter(isStored))
        this.refuseOwned(declared, dependency, entity);

      return;
    }

    const stored = new Key(dependency).entityOf('Storage');
    const entity = stored === undefined ? undefined : lowerFirst(stored);
    if (!entity || !isStored(entity) || this.refuseOwned(declared, dependency, entity))
      return;
    if (new AppClass(declared).entities.map(lowerFirst).includes(entity)) return;

    this.refuse(
      'storage-outside-repository',
      declared.filePath,
      `${declared.ctor.name}(${dependency})`,
      `${declared.ctor.name} asks for ${dependency}. Ask for the repository instead: ` +
        `constructor(private ${entity}: Repository<${upperFirst(entity)}>) {}.`,
    );
  }

  private refuseOwned(declared: Declared, dependency: string, entity: string): boolean {
    const owner = this.ownerOf(entity);
    if (!owner || owner === declared.ctor.name) return false;

    this.refuse(
      'aggregate-storage-reached',
      declared.filePath,
      `${declared.ctor.name}(${dependency})`,
      `${declared.ctor.name} asks for ${dependency}, but ${entity} belongs to ${owner}. Ask for that instead: ` +
        `constructor(private ${entity}: ${owner}) {}.`,
    );

    return true;
  }

  private ownedByAggregates() {
    return this.frond.providers
      .map((provider) => ({ provider, entities: new AppClass(provider).entities }))
      .filter(({ entities }) => entities.length > 1)
      .flatMap(({ provider, entities }) =>
        entities.map((entity) => ({ provider, entity: lowerFirst(entity) })),
      );
  }

  private refuse(code: string, filePath: string, subject: string, message: string): void {
    this.findings.push({
      severity: 'blocking',
      code,
      filePath,
      frond: this.frond.name,
      subject,
      message,
    });
  }
}
