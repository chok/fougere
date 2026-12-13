import { lowerFirst, upperFirst } from '@fougere/schema';
import { nameOf, type FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import { type ProviderEntry } from '../descriptor/ProviderEntry.js';
import type { Subject } from '../descriptor/Subject.js';
import { entitiesKeptBy } from '../prefab/Repository.js';
import { entityOfStorageKey, membersOfTogetherKey } from '../storage/Storage.js';
import { subjectsOf } from '../wire/SubjectKey.js';
import type { Diagnostic } from '../diagnostic.js';

/** One name, one file: two providers under one key and the second silently replaces the first. */
export function sharedNames(frond: FrondDescriptor, refused: Diagnostic[]): void {
  const declared = new Map<string, string>();

  for (const provider of frond.providers) {
    const name = nameOf(provider);
    const first = declared.get(name);
    if (first !== undefined) {
      refused.push({
        severity: 'blocking',
        code: 'provider-name-taken',
        filePath: provider.filePath,
        frond: frond.name,
        subject: name,
        message: `Two classes are named ${name}, here and in ${first}. Rename one.`,
      });
    }
    declared.set(name, provider.filePath);
  }
}

/** Who owns an entity's storage. */
export function ownersOf(
  providers: readonly ProviderEntry[],
  frond: string,
  refused: Diagnostic[],
): Map<string, string> {
  const owners = new Map<string, string>();
  const contested = new Set<string>();
  for (const provider of providers) {
    const owned = entitiesKeptBy(provider);
    if (owned.length < 2) continue;
    for (const entity of owned) {
      const name = lowerFirst(entity);
      const first = owners.get(name);
      if (first && first !== provider.ctor.name) {
        refused.push({
          severity: 'blocking',
          code: 'entity-owned-twice',
          filePath: provider.filePath,
          frond,
          subject: name,
          message: `${name} is in both ${first} and ${provider.ctor.name}. Keep it in one.`,
        });
        contested.add(name);
        continue;
      }
      owners.set(name, provider.ctor.name);
    }
  }
  for (const name of contested) owners.delete(name);

  return owners;
}

function refuseStorageReached(
  decl: Pick<Subject, 'ctor' | 'deps' | 'filePath' | 'extends'>,
  frond: string,
  owners: Map<string, string>,
  known: (entity: string) => boolean,
  refused: Diagnostic[],
): void {
  const allowed = entitiesKeptBy(decl).map(lowerFirst);

  for (const dep of decl.deps) {
    const framed = membersOfTogetherKey(dep);
    if (framed) {
      const members = framed.entities.map(lowerFirst).filter(known);
      for (const entity of members) reachesOwned(decl, dep, entity, frond, owners, refused);
      continue;
    }

    const [repository, ...more] = subjectsOf(dep, 'Repository') ?? [];
    if (repository && more.length === 0) {
      if (known(lowerFirst(repository))) reachesOwned(decl, dep, lowerFirst(repository), frond, owners, refused);
      continue;
    }

    const entity = entityOfStorageKey(dep, known);
    if (!entity) continue;
    if (reachesOwned(decl, dep, entity, frond, owners, refused)) continue;
    if (allowed.includes(entity)) continue;

    refused.push({
      severity: 'blocking',
      code: 'storage-outside-repository',
      filePath: decl.filePath,
      frond,
      subject: `${decl.ctor.name}(${dep})`,
      message: `${decl.ctor.name} asks for ${dep}. Ask for the repository instead: `
        + `constructor(private ${entity}: Repository<${upperFirst(entity)}>) {}.`,
    });
  }
}

function reachesOwned(
  decl: { ctor: { name: string }; filePath: string },
  dep: string,
  entity: string,
  frond: string,
  owners: Map<string, string>,
  refused: Diagnostic[],
): boolean {
  const owner = owners.get(entity);
  if (!owner || owner === decl.ctor.name) return false;

  refused.push({
    severity: 'blocking',
    code: 'aggregate-storage-reached',
    filePath: decl.filePath,
    frond,
    subject: `${decl.ctor.name}(${dep})`,
    message: `${decl.ctor.name} asks for ${dep}, but ${entity} belongs to ${owner}. Ask for that instead: `
      + `constructor(private ${entity}: ${owner}) {}.`,
  });

  return true;
}

export function storageInUserCode(
  frond: FrondDescriptor,
  owners: Map<string, string>,
  known: (entity: string) => boolean,
  refused: Diagnostic[],
): void {
  const facades = [
    ...frond.handlers,
    ...frond.presenters,
    ...frond.collectors,
  ];
  const holders = frond.providers;

  for (const decl of [...facades, ...holders]) {
    refuseStorageReached(decl, frond.name, owners, known, refused);
  }
}
