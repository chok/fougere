import type { DoorRequest } from '../../wire/DoorRequest.js';
import type { StateKeeper } from './StateKeeper.js';
import type { StateKeeping } from './StateKeeping.js';
import type { DeclaredState } from './States.js';

/** What the caller of one request keeps between two of them: read as it arrives, written before it is answered. */
export class RequestState {
  private readonly namesByKeeper: ReadonlyMap<StateKeeper, DeclaredState[]>;

  constructor(
    private readonly keeping: StateKeeping,
    private readonly request: DoorRequest,
    private readonly carrier: unknown,
    carriedOver: string | undefined,
  ) {
    const declaredNames =
      carrier === undefined
        ? []
        : keeping.declared.filter(({ keeper }) => keeper.over === carriedOver);
    this.namesByKeeper = Map.groupBy(declaredNames, ({ keeper }) => keeper);
  }

  async read(): Promise<void> {
    for (const [keeper, names] of this.namesByKeeper) {
      const tokens = await keeper.read(this.carrier, names, this.keeping.storageFor);
      for (const { name } of names) {
        this.request.keepable.add(name);
        const token = tokens.get(name);
        const value =
          token === undefined ? undefined : await this.keeping.seal.open(token);
        if (value !== undefined) this.request.arrived.set(name, value);
      }
    }
  }

  /** Hands each keeper what the calls wrote, signed. */
  async write(): Promise<void> {
    for (const [keeper, names] of this.namesByKeeper) {
      const changed = names.filter(({ name }) => this.request.written.has(name));
      if (changed.length === 0) continue;

      const written = await Promise.all(
        changed.map(async ({ name, options }) => ({
          name,
          options,
          token: await this.tokenOf(name),
        })),
      );
      await keeper.write(this.carrier, written, this.keeping.storageFor);
    }
  }

  /** `undefined` forgets the name. */
  private async tokenOf(name: string): Promise<string | undefined> {
    const value = this.request.written.get(name);

    return value === undefined ? undefined : this.keeping.seal.close(value);
  }
}
