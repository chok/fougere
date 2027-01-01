import { describe, expect, it } from 'vitest';
import type { CallRecord } from '@fougere/core';
import { CallTrees, type CallNode } from '../src/logs/CallTrees.js';

const call = (id: number, more: Partial<CallRecord> = {}): CallRecord => ({
  id,
  seq: id,
  address: 'order',
  operation: `op${id}`,
  startedAt: id,
  status: 'ok',
  ms: 1,
  ...more,
});
const names = ({ call: { operation }, made }: CallNode): unknown =>
  made.length > 0 ? [operation, made.map(names)] : operation;

describe('the calls `fougere logs` follows', () => {
  it('are given once each is over with all it set off, whatever the order they end in', () => {
    const trees = new CallTrees();

    expect(
      trees.take([call(1, { status: 'running', ms: undefined }), call(2, { parent: 1 })]),
    ).toEqual([]);
    expect(
      trees
        .take([
          call(1),
          call(3, { parent: 1, status: 'running', ms: undefined }),
          call(4),
        ])
        .map(names),
    ).toEqual(['op4']);
    expect(trees.take([call(3, { parent: 1 })]).map(names)).toEqual([
      ['op1', ['op2', 'op3']],
    ]);
    expect(trees.take([])).toEqual([]);
  });

  it('are told once while they last, when they last', () => {
    const trees = new CallTrees();
    trees.take([call(1, { status: 'running', ms: undefined, startedAt: 0 })]);

    expect(trees.late(2_000, 1_000)).toEqual([]);
    expect(trees.late(2_000, 3_000).map(({ id }) => id)).toEqual([1]);
    expect(trees.late(2_000, 4_000)).toEqual([]);
  });
});
