import { appendFileSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { RPC_ADDRESS, type Transport } from '@fougere/core';

/** The calls a test run sent to another process, and the ones a test broke on the way. */
export class Crossings {
  static readonly directory = join('.fougere', 'crossings');

  constructor(private readonly root: string) {}

  /** The transport to another process, noting each operation that crosses it. */
  noting(inner: Transport): Transport {
    return (call, invocation) => {
      if (call.address !== RPC_ADDRESS)
        this.note('crossed', `${call.address}.${call.op}`);

      return inner(call, invocation);
    };
  }

  /** Note that a test put a fault in front of these operations. */
  broken(operations: readonly string[]): void {
    for (const operation of operations) this.note('broken', operation);
  }

  /** Forget what an earlier run noted. */
  clear(): void {
    rmSync(join(this.root, Crossings.directory), { recursive: true, force: true });
  }

  /** The operations a test run crossed and never broke, in name order. */
  neverBroken(): string[] {
    const lines = this.lines();
    const broken = new Set(
      lines.filter((line) => line.kind === 'broken').map((line) => line.operation),
    );

    return [
      ...new Set(
        lines.filter((line) => line.kind === 'crossed').map((line) => line.operation),
      ),
    ]
      .filter((operation) => !broken.has(operation))
      .sort();
  }

  private note(kind: 'crossed' | 'broken', operation: string): void {
    const directory = join(this.root, Crossings.directory);
    mkdirSync(directory, { recursive: true });
    appendFileSync(
      join(directory, `${process.pid}.jsonl`),
      `${JSON.stringify({ kind, operation })}\n`,
    );
  }

  private lines(): { kind: 'crossed' | 'broken'; operation: string }[] {
    const directory = join(this.root, Crossings.directory);
    let files: string[];
    try {
      files = readdirSync(directory);
    } catch {
      return [];
    }

    return files.flatMap((file) =>
      readFileSync(join(directory, file), 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line)),
    );
  }
}
