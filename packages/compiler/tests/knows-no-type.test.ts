/** The scan copies a type and leaves its meaning to core, so it names none of Fougere's. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Markers } from '@fougere/core';

const scan = join(import.meta.dirname, '../src');
const ASKED_FOR = [
  'Repository',
  'Storage',
  'Crud',
  'Mirror',
  'Collect',
  'Present',
  'Facade',
  'Emit',
  'Transaction',
  'Env',
  'Dispatcher',
  'Rest',
  'Logger',
  'Reads',
];

describe('the scan', () => {
  it('names no type of Fougere', () => {
    const named = new RegExp(
      `['"\`](${[...Markers.names, ...ASKED_FOR].join('|')})[<'"\`]`,
    );
    const found = readdirSync(scan, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.ts'))
      .flatMap((file) =>
        readFileSync(join(scan, file), 'utf8')
          .split('\n')
          .filter((line) => named.test(line) && !/^\s*(\/?\*)/.test(line))
          .map((line) => `${file}: ${line.trim()}`),
      );

    expect(found).toEqual([]);
  });
});
