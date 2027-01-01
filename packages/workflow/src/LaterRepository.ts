import {
  Call,
  NotFoundError,
  Repository,
  RouteAddress,
  type Storage,
} from '@fougere/core';
import Later from './Later.js';

/** The calls waiting for their hour, and the take that says one process is making them. */
export default class LaterRepository extends Repository<Later> {
  private static readonly TAKE_MS = 30_000;

  constructor(
    storage: Storage<Later>,
    private now: () => number = Date.now,
  ) {
    super(storage);
  }

  async keep(call: Call, runAt: number): Promise<void> {
    const { runAt: _hour, ...invocation } = call.invocation;
    await this.create({
      id: crypto.randomUUID(),
      address: call.address.address,
      operation: call.address.operation,
      invocation,
      runAt,
    });
  }

  /** The calls whose hour has passed and whom nobody is making right now. */
  async due(): Promise<Later[]> {
    const rows = await this.list();
    const now = this.now();

    return rows.filter((row) => row.runAt <= now && (row.takenUntil ?? 0) <= now);
  }

  /** Hold this one, or say another process already has it, or made it since. */
  async take(id: string): Promise<'taken' | 'busy'> {
    let answer: 'taken' | 'busy' = 'busy';
    try {
      await this.storages[0].update(id, ({ takenUntil }) => {
        answer = (takenUntil ?? 0) > this.now() ? 'busy' : 'taken';

        return answer === 'taken'
          ? { takenUntil: this.now() + LaterRepository.TAKE_MS }
          : {};
      });
    } catch (refusal) {
      if (!(refusal instanceof NotFoundError)) throw refusal;
    }

    return answer;
  }

  async done(id: string): Promise<void> {
    await this.delete(id);
  }

  /** Rebuilds what was kept — the address flat, the invocation whole. */
  callOf(row: Later): Call {
    return new Call(
      new RouteAddress({ address: row.address, operation: row.operation }),
      row.invocation as Record<string, unknown>,
    );
  }
}
