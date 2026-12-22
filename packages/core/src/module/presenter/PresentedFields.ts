import { Key } from '../../wire/Key.js';
import type { FrondDescriptor } from '../../descriptor/FrondDescriptor.js';
import { PortChain } from '../../descriptor/PortChain.js';
import type { PresenterEntry } from '../../descriptor/PresenterEntry.js';
import type { ProviderEntry } from '../../descriptor/ProviderEntry.js';
import type { Diagnostic } from '../../diagnostic.js';
import { getPresenterFields } from '../../prefab/presenter.js';

type Chained = Pick<FrondDescriptor, 'name'> & { providers?: readonly Pick<ProviderEntry, 'ctor' | 'deps' | 'implements' | 'filePath'>[] };

type Presenting = Pick<PresenterEntry, 'entityName' | 'fields'> & { ctor?: { name: string } };

/** The fields a `Present<Post>` chain computes — what GraphQL types, beside the boot that runs them. */
export class PresentedFields {
  /** A field two classes of the chain compute. */
  readonly refusals: Diagnostic[] = [];

  private readonly computedBy: Map<string, string>;

  constructor(frond: Chained, presenter: Presenting) {
    const port = Key.present(presenter.entityName);
    this.computedBy = new Map(presenter.fields.map((field) => [field, presenter.ctor?.name ?? 'Present'] as const));

    for (const link of PortChain.linksOf(port, frond.providers ?? [])) {
      for (const field of getPresenterFields(link.ctor)) {
        const first = this.computedBy.get(field);
        if (first === undefined) this.computedBy.set(field, link.ctor.name);
        else this.refusals.push({
          severity: 'blocking',
          code: 'presenter-field-twice',
          frond: frond.name,
          subject: `${port}.${field}`,
          filePath: link.filePath,
          message: `${first} and ${link.ctor.name} both compute ${field} for ${port}. Keep it in one of them.`,
        });
      }
    }
  }

  get names(): string[] {
    return [...this.computedBy.keys()];
  }
}
