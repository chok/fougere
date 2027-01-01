import type { CallRecord } from '@fougere/core';
import type { Line } from '../../ring/LineRing.js';
import type { Statement } from '../../ring/StatementRing.js';
import type { PanelState } from './PanelState.js';

export type TreeNode =
  | { kind: 'call'; at: number; tree: CallTree }
  | { kind: 'statement'; at: number; statements: Statement[] }
  | { kind: 'line'; at: number; line: Line };

/** A call and all it set off, in the order it did. */
export class CallTree {
  /** A line is dated to the millisecond: it comes after what began in the same one, since it mostly tells it. */
  private static readonly WITHIN_ITS_MS = 0.999;

  readonly nodes: readonly TreeNode[];

  constructor(
    state: PanelState,
    readonly call: CallRecord,
  ) {
    const statements = state.statements.filter((statement) => statement.call === call.id);
    this.nodes = [
      ...state.childrenOf(call.id).map(
        (child): TreeNode => ({
          kind: 'call',
          at: child.startedAt,
          tree: new CallTree(state, child),
        }),
      ),
      ...this.grouped(statements),
      ...state.lines
        .filter((line) => line.call === call.id)
        .map(
          (line): TreeNode => ({
            kind: 'line',
            at: line.at + CallTree.WITHIN_ITS_MS,
            line,
          }),
        ),
    ].sort((one, other) => one.at - other.at);
  }

  /** The time it waited for nothing it set off: its own work, or something this process does not see. */
  ownMs(): number | undefined {
    const { ms, startedAt } = this.call;
    if (ms === undefined) return undefined;

    const end = startedAt + ms;
    const waits = this.nodes
      .flatMap((node) => this.waitOf(node))
      .sort(([one], [other]) => one - other);
    let [waited, reached] = [0, startedAt];
    for (const [from, to] of waits) {
      const [start, stop] = [Math.max(from, reached), Math.min(to, end)];
      if (stop > start) waited += stop - start;
      reached = Math.max(reached, stop);
    }

    return Math.max(0, ms - waited);
  }

  /** How many calls and how many statements, itself left out. */
  counts(): { calls: number; statements: number } {
    return this.nodes.reduce(
      (sum, node) => {
        if (node.kind === 'statement')
          return { ...sum, statements: sum.statements + node.statements.length };
        if (node.kind === 'line') return sum;
        const inner = node.tree.counts();

        return {
          calls: sum.calls + 1 + inner.calls,
          statements: sum.statements + inner.statements,
        };
      },
      { calls: 0, statements: 0 },
    );
  }

  /** Nobody waits for what listens to an event. */
  private waitOf(node: TreeNode): [from: number, to: number][] {
    if (node.kind === 'line') return [];
    if (node.kind === 'statement')
      return node.statements.map(({ at, ms }) => [at - ms, at]);
    const { startedAt, ms, isAnnounced } = node.tree.call;

    return isAnnounced || ms === undefined ? [] : [[startedAt, startedAt + ms]];
  }

  /** The same statement asked again and again is one line that says how many times. */
  private grouped(statements: readonly Statement[]): TreeNode[] {
    const groups: Statement[][] = [];
    for (const statement of statements) {
      const last = groups.at(-1);
      if (last?.[0]!.sql === statement.sql) last.push(statement);
      else groups.push([statement]);
    }

    return groups.map((group) => ({
      kind: 'statement',
      at: group[0]!.at - group[0]!.ms,
      statements: group,
    }));
  }
}
