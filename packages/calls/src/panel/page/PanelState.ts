import type { CallRecord } from '@fougere/core';
import type { Line } from '../../ring/LineRing.js';
import type { Statement } from '../../ring/StatementRing.js';
import type { ServedFrond, ServedOperation } from '../../ServedModel.js';
import type { PanelSnapshot } from '../PanelSource.js';

/** What the page knows of the app: what it had when the page opened, then all that happened. */
export class PanelState {
  private static readonly MAX_CALLS = 1_000;

  private static readonly MAX_ENTRIES = 3_000;

  name = '';

  /** The fronds of this process. */
  fronds: readonly string[] = [];

  served: readonly ServedFrond[] = [];

  readonly calls = new Map<number, CallRecord>();

  lines: Line[] = [];

  statements: Statement[] = [];

  /** An app that starts again takes the place of the one before. */
  open({ name, fronds, served, calls, lines, statements }: PanelSnapshot): void {
    Object.assign(this, { name, fronds, served, lines, statements });
    this.calls.clear();
    for (const call of calls) this.calls.set(call.id, call);
  }

  addCall(call: CallRecord): void {
    this.calls.set(call.id, call);
    if (this.calls.size > PanelState.MAX_CALLS)
      this.calls.delete(this.calls.keys().next().value!);
  }

  addLine(line: Line): void {
    this.lines = [...this.lines, line].slice(-PanelState.MAX_ENTRIES);
  }

  addStatement(statement: Statement): void {
    this.statements = [...this.statements, statement].slice(-PanelState.MAX_ENTRIES);
  }

  /** The calls somebody made from outside, the last one first. */
  roots(): CallRecord[] {
    return [...this.calls.values()]
      .filter(({ parent }) => parent === undefined)
      .reverse();
  }

  childrenOf(id: number): CallRecord[] {
    return [...this.calls.values()].filter(({ parent }) => parent === id);
  }

  operation({ address, operation }: CallRecord): ServedOperation | undefined {
    return this.served
      .flatMap(({ operations }) => operations)
      .find(({ name }) => name === `${address}.${operation}`);
  }
}
