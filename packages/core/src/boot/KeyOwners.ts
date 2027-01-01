import { Key } from '../wire/Key.js';
import type { Fronds } from '../descriptor/Fronds.js';
import type { Diagnostic } from '../diagnostic.js';

interface OwnedKey {
  key: string;
  frond: string;
  kind: string;
  filePath: string;
}

/** The keys a frond answers for the whole app, each belonging to one frond. */
export class KeyOwners {
  constructor(private readonly fronds: Fronds) {}

  refusals(): Diagnostic[] {
    const owners = new Map<string, OwnedKey>();

    return this.ownedKeys().flatMap((claimed) => {
      const first = owners.get(claimed.key);
      if (first && first.frond !== claimed.frond) return [this.refusalOf(claimed, first)];
      owners.set(claimed.key, claimed);

      return [];
    });
  }

  private ownedKeys(): OwnedKey[] {
    return this.fronds
      .filter((frond) => !frond.isRemote())
      .flatMap(({ name: frond, handlers, presenters }) => [
        ...handlers.map(({ address, filePath }) => ({
          key: Key.facade(address),
          frond,
          kind: 'handler',
          filePath,
        })),
        ...presenters.map(({ entityName, filePath }) => ({
          key: Key.present(entityName),
          frond,
          kind: 'presenter',
          filePath,
        })),
      ]);
  }

  private refusalOf(
    { key, frond, kind, filePath }: OwnedKey,
    first: OwnedKey,
  ): Diagnostic {
    return {
      severity: 'blocking',
      code: 'frond-key-taken',
      filePath,
      frond,
      subject: key,
      message:
        `The fronds '${first.frond}' and '${frond}' both have a ${kind} answering ${key}, the other in ${first.filePath}. ` +
        'Rename one, or run one of them in another process (processes:).',
    };
  }
}
