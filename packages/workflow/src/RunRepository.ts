import { ConflictError, Repository, type Storage } from '@fougere/core';
import Run from './Run.js';

/** The runs, and the lease that says one process is driving. */
export default class RunRepository extends Repository<Run> {
  private static readonly LEASE_MS = 30_000;

  constructor(
    storage: Storage<Run>,
    private now: () => number = Date.now,
  ) {
    super(storage);
  }

  /** Take this release on, or say it is already someone's — the same row either way. */
  async open(entity: string, key: string, owner: string): Promise<'taken' | 'busy'> {
    const id = RunRepository.idOf(entity, key);
    if (!(await this.findById(id)) && (await this.begin(id, entity, key, owner)))
      return 'taken';

    let answer: 'taken' | 'busy' = 'busy';
    await this.storages[0].update(id, ({ status, leaseUntil, leaseOwner }) => {
      answer =
        status === 'running' && leaseUntil > this.now() && leaseOwner !== owner
          ? 'busy'
          : 'taken';

      return answer === 'taken'
        ? { status: 'running', ...this.lease(owner), finishedAt: null }
        : {};
    });

    return answer;
  }

  async close(entity: string, key: string): Promise<void> {
    await this.update(RunRepository.idOf(entity, key), {
      status: 'done',
      finishedAt: this.now(),
    });
  }

  /** Give the lease up and leave the run open, so the next sweep finishes it. */
  async leave(entity: string, key: string): Promise<void> {
    await this.update(RunRepository.idOf(entity, key), { leaseUntil: this.now() });
  }

  /** Runs whose driver stopped saying it was alive — what a sweep has to finish. */
  async abandoned(): Promise<Run[]> {
    const running = await this.findAllBy({ status: 'running' });

    return running.filter((run) => run.leaseUntil <= this.now());
  }

  /** False when another process began it first. */
  private async begin(
    id: string,
    entity: string,
    key: string,
    owner: string,
  ): Promise<boolean> {
    try {
      await this.create({
        id,
        entity,
        key: String(key),
        status: 'running',
        ...this.lease(owner),
      });

      return true;
    } catch (refusal) {
      if (refusal instanceof ConflictError) return false;
      throw refusal;
    }
  }

  /** `user:ada`: released again, it is the same run. */
  private static idOf(entity: string, key: string): string {
    return `${entity}:${key}`;
  }

  private lease(owner: string): Pick<Run, 'leaseOwner' | 'leaseUntil'> {
    return { leaseOwner: owner, leaseUntil: this.now() + RunRepository.LEASE_MS };
  }
}
