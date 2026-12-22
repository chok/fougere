import type { Fronds } from '../descriptor/Fronds.js';
import type { Diagnostic } from '../diagnostic.js';
import { presenterKeyOf } from '../prefab/presenter.js';
import { facadeKeyOf } from '../wire/Facade.js';

interface Claimed {
  key: string;
  frond: string;
  kind: string;
  filePath: string;
}

/** The keys a frond answers for the whole app, each belonging to one frond. */
export class KeyOwners {
  constructor(private readonly fronds: Fronds) {}

  refusals(): Diagnostic[] {
    const owners = new Map<string, Claimed>();

    return this.claimed().flatMap((claimed) => {
      const first = owners.get(claimed.key);
      if (first && first.frond !== claimed.frond) return [this.refusalOf(claimed, first)];
      owners.set(claimed.key, claimed);

      return [];
    });
  }

  private claimed(): Claimed[] {
    return this.fronds.filter((frond) => !frond.isRemote()).flatMap(({ name: frond, handlers, presenters }) => [
      ...handlers.map(({ address, filePath }) => ({ key: facadeKeyOf(address), frond, kind: 'handler', filePath })),
      ...presenters.map(({ entityName, filePath }) => ({ key: presenterKeyOf(entityName), frond, kind: 'presenter', filePath })),
    ]);
  }

  private refusalOf({ key, frond, kind, filePath }: Claimed, first: Claimed): Diagnostic {
    return {
      severity: 'blocking',
      code: 'frond-key-taken',
      filePath,
      frond,
      subject: key,
      message: `The fronds '${first.frond}' and '${frond}' both have a ${kind} answering ${key}, the other in ${first.filePath}. `
        + 'Rename one, or run one of them in another process (processes:).',
    };
  }
}
