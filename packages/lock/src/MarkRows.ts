import type { StorageFactory } from '@fougere/core';
import FougereTarget, { FOUGERE_TARGET } from './FougereTarget.js';

export type MarkState = 'live' | 'gone';

type Mark = { state?: string };

/** The marks a source keeps, one row per target it names in another source. */
export class MarkRows {
  constructor(private readonly factory: StorageFactory) {}

  /** Makes sure each target has its mark; two processes may place one at the same time. */
  async place(targets: readonly string[]): Promise<void> {
    const rows = this.rows();
    const existing = await rows.findByKeys([...targets]);
    for (const target of targets.filter((one) => !existing.has(one))) {
      try {
        await rows.create({ id: target, state: 'live' });
      } catch (refusal) {
        if (!(await rows.findById(target))) throw refusal;
      }
    }
  }

  async states(targets: readonly string[]): Promise<Map<string, MarkState>> {
    const rows = await this.rows().findByKeys([...targets]);

    return new Map(
      targets.map((target) => [target, this.stateOf(rows.get(target))] as const),
    );
  }

  async set(target: string, state: MarkState): Promise<void> {
    await this.rows().update(target, { state });
  }

  /** Changes a mark from what it is, holding its row until the transaction around ends; answers what it was. */
  async change(
    target: string,
    next: (state: MarkState) => MarkState,
  ): Promise<MarkState> {
    let was: MarkState = 'live';
    await this.rows().update(target, (mark: Mark) => {
      was = this.stateOf(mark);

      return { state: next(was) };
    });

    return was;
  }

  async forget(targets: readonly string[]): Promise<void> {
    for (const target of targets) await this.rows().delete(target);
  }

  private stateOf(mark: Mark | undefined): MarkState {
    return mark?.state === 'gone' ? 'gone' : 'live';
  }

  private rows() {
    return this.factory(FougereTarget, FOUGERE_TARGET);
  }
}
