import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, type App, type Logger } from '@fougere/core';
import { file } from '../src/index.js';

const directory = mkdtempSync(join(tmpdir(), 'fougere-files-'));
const read = (path: string) =>
  existsSync(path)
    ? readFileSync(path, 'utf8')
        .trim()
        .split('\n')
        .map(
          (line) =>
            JSON.parse(line) as { message: string; args?: Record<string, unknown>[] },
        )
    : [];

let app: App;
async function writing(...paths: string[]): Promise<Logger> {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  app = await createApp({ fronds: [], extensions: paths.map(file) });

  return app.container.resolve<Logger>('Logger');
}
afterEach(async () => {
  await app.dispose();
  vi.restoreAllMocks();
});

describe('lines sent to files', () => {
  it('reach each of them', async () => {
    const paths = ['one.jsonl', 'other.jsonl'].map((name) => join(directory, name));
    (await writing(...paths)).info('hello');

    await vi.waitFor(() =>
      expect(
        paths.map((path) => read(path).some(({ message }) => message === 'hello')),
      ).toEqual([true, true]),
    );
  });

  it('are in the order they were written, a long one included', async () => {
    const path = join(directory, 'order.jsonl');
    const logger = await writing(path);
    const messages = Array.from({ length: 200 }, (_, rank) => `line ${rank}`);
    messages.forEach((message, rank) =>
      logger.info(message, rank % 3 === 0 ? { text: 'x'.repeat(20_000) } : {}),
    );
    await vi.waitFor(() => expect(read(path).at(-1)?.message).toBe('line 199'));

    expect(
      read(path)
        .map(({ message }) => message)
        .filter((message) => message.startsWith('line ')),
    ).toEqual(messages);
  });

  it('say what an error said, and take a value JSON has no word for', async () => {
    const path = join(directory, 'odd.jsonl');
    const logger = await writing(path);
    const around: Record<string, unknown> = { size: 12n };
    around.self = around;
    logger.info('failed', new Error('disk full', { cause: new Error('no space') }));
    logger.info('odd', around);
    await vi.waitFor(() => expect(read(path).at(-1)?.message).toBe('odd'));

    expect(
      read(path)
        .slice(-2)
        .map(({ args }) => args),
    ).toMatchObject([
      [{ name: 'Error', message: 'disk full', cause: { message: 'no space' } }],
      [{ size: '12', self: '[circular]' }],
    ]);
  });
});
