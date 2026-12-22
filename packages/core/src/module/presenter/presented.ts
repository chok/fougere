import type { Diagnostic } from '../../diagnostic.js';
import type { FrondDescriptor } from '../../descriptor/FrondDescriptor.js';
import type { PresenterEntry } from '../../descriptor/PresenterEntry.js';
import type { ProviderEntry } from '../../descriptor/ProviderEntry.js';
import { getPresenterFields, presenterKeyOf } from '../../prefab/presenter.js';

/** The fields a `Present<Post>` chain computes — what GraphQL types, beside the boot that runs them. */
export function presentedFields(frond: Chained, presenter: Chaining): string[] {
  return chainFields(frond, presenter, []);
}

type Chained = Pick<FrondDescriptor, 'name'> & { providers?: readonly Pick<ProviderEntry, 'ctor' | 'deps' | 'implements' | 'filePath'>[] };

type Chaining = Pick<PresenterEntry, 'entityName' | 'fields'> & { ctor?: { name: string } };

/** The fields a chain computes; a field two classes compute is refused. */
export function chainFields(frond: Chained, presenter: Chaining, refused: Diagnostic[]): string[] {
  const key = presenterKeyOf(presenter.entityName);
  const links = (frond.providers ?? []).filter((provider) => provider.implements?.includes(key) && provider.deps.includes(key));
  const computedBy = new Map(presenter.fields.map((field) => [field, presenter.ctor?.name ?? 'Present'] as const));
  for (const link of links) {
    for (const field of getPresenterFields(link.ctor)) {
      const first = computedBy.get(field);
      if (first === undefined) {
        computedBy.set(field, link.ctor.name);
        continue;
      }
      refused.push({
        severity: 'blocking',
        code: 'presenter-field-twice',
        frond: frond.name,
        subject: `${presenterKeyOf(presenter.entityName)}.${field}`,
        filePath: link.filePath,
        message: `${first} and ${link.ctor.name} both compute ${field} for ${presenterKeyOf(presenter.entityName)}. Keep it in one of them.`,
      });
    }
  }

  return [...computedBy.keys()];
}
