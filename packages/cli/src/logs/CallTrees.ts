import type { CallRecord } from '@fougere/core';

/** A call, and those it made. */
export interface CallNode {
  call: CallRecord;
  made: CallNode[];
}

/** The calls of one app as they come, given back once each is over with all it set off. */
export class CallTrees {
  /** How many calls wait at most for one that never ends. */
  private static readonly MAX = 2_000;

  private readonly calls = new Map<number, CallRecord>();

  private readonly told = new Set<number>();

  /** Forgets everything: the app started again. */
  clear(): void {
    this.calls.clear();
    this.told.clear();
  }

  /** Takes what moved, and gives what is over, the first to begin first. */
  take(moved: readonly CallRecord[]): CallNode[] {
    for (const call of moved) this.calls.set(call.id, call);
    while (this.calls.size > CallTrees.MAX)
      this.calls.delete(this.calls.keys().next().value!);

    const over = [...this.calls.values()]
      .filter(({ parent }) => parent === undefined || !this.calls.has(parent))
      .map((call) => this.nodeOf(call))
      .filter((node) => this.isOver(node));
    for (const node of over) this.release(node);

    return over.sort((one, other) => one.call.startedAt - other.call.startedAt);
  }

  /** The calls still running after so long, each told once: one that never ends would never be seen. */
  late(ms: number, now = Date.now()): CallRecord[] {
    const late = [...this.calls.values()].filter(
      ({ id, status, startedAt }) =>
        status === 'running' && now - startedAt > ms && !this.told.has(id),
    );
    for (const { id } of late) this.told.add(id);

    return late;
  }

  private nodeOf(call: CallRecord): CallNode {
    const made = [...this.calls.values()]
      .filter(({ parent }) => parent === call.id)
      .sort((one, other) => one.startedAt - other.startedAt);

    return { call, made: made.map((one) => this.nodeOf(one)) };
  }

  private isOver({ call, made }: CallNode): boolean {
    return (
      call.status !== 'running' &&
      call.ms !== undefined &&
      made.every((node) => this.isOver(node))
    );
  }

  private release({ call, made }: CallNode): void {
    this.calls.delete(call.id);
    this.told.delete(call.id);
    for (const node of made) this.release(node);
  }
}
