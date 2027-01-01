import { Key } from '../../wire/Key.js';
import type { FrondDescriptor } from '../../descriptor/FrondDescriptor.js';
import { PortChain } from '../../descriptor/PortChain.js';
import type { PresenterEntry } from '../../descriptor/PresenterEntry.js';
import type { PresenterFieldMeta } from '../../descriptor/PresenterFieldMeta.js';
import type { ProviderEntry } from '../../descriptor/ProviderEntry.js';
import type { Diagnostic } from '../../diagnostic.js';
import { AppClass } from '../../prefab/AppClass.js';

type Chained = Pick<FrondDescriptor, 'name'> & {
  providers?: readonly Pick<
    ProviderEntry,
    'ctor' | 'deps' | 'implements' | 'filePath' | 'fieldMeta'
  >[];
};

type Presenting = Pick<PresenterEntry, 'entityName' | 'fields'> & {
  ctor?: { name: string };
  fieldMeta?: readonly PresenterFieldMeta[];
};

/** The fields a `Present<Post>` chain computes — what GraphQL types, beside the boot that runs them. */
export class PresentedFields {
  /** A field two classes of the chain compute. */
  readonly refusals: Diagnostic[] = [];

  /** What is known of each, in the order the chain computes them. */
  readonly all: readonly PresenterFieldMeta[];

  constructor(frond: Chained, presenter: Presenting) {
    const port = Key.present(presenter.entityName);
    const computedBy = new Map(
      presenter.fields.map(
        (field) => [field, presenter.ctor?.name ?? 'Present'] as const,
      ),
    );
    const metas = [...(presenter.fieldMeta ?? [])];

    for (const wrapper of PortChain.wrappersOf(port, frond.providers ?? [])) {
      for (const field of new AppClass(wrapper).fields) {
        const first = computedBy.get(field);
        if (first === undefined) computedBy.set(field, wrapper.ctor.name);
        else
          this.refusals.push({
            severity: 'blocking',
            code: 'presenter-field-twice',
            frond: frond.name,
            subject: `${port}.${field}`,
            filePath: wrapper.filePath,
            message: `${first} and ${wrapper.ctor.name} both compute ${field} for ${port}. Keep it in one of them.`,
          });
      }
      metas.push(...(wrapper.fieldMeta ?? []));
    }

    this.all = [...computedBy.keys()].map(
      (name) => metas.find((meta) => meta.name === name) ?? { name },
    );
  }

  get names(): string[] {
    return this.all.map(({ name }) => name);
  }
}
