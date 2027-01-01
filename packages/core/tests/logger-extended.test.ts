/** `Logger` is made to be extended: a class of the app changes a line, and what it keeps of the logger is there for it. */
import { afterEach, expect, it, vi } from 'vitest';
import { Logger, type LogRecord } from '../src/index.js';

class RedactingLogger extends Logger {
  protected override log(
    level: LogRecord['level'],
    message: string,
    args: unknown[],
  ): void {
    super.log(level, `${this.name}: ${message.replace(/\d{16}/g, '****')}`, args);
  }
}

afterEach(() => {
  vi.restoreAllMocks();
});

it('lets a class of the app change every line it writes', () => {
  const printed = vi.spyOn(console, 'info').mockImplementation(() => {});
  new RedactingLogger('shop', { color: false }).info('paid with 4242424242424242');

  expect(printed.mock.calls[0]![1]).toBe('shop: paid with ****');
});
