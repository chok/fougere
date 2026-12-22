/** Where `fougere serve` listens, which is not always where the others reach it. */
import { describe, expect, it } from 'vitest';
import ServeCommand from '../app/commands/ServeCommand.js';

describe('the port a process listens on', () => {
  it.each([
    ['http://127.0.0.1:4620', '8080', 4620],
    ['http://localhost:4620', undefined, 4620],
    ['http://[::1]:4620', undefined, 4620],
    ['https://blog.example.com', '8080', 8080],
    ['https://blog.example.com:8443', undefined, 4100],
    ['binding://BLOG', undefined, 4100],
    [undefined, '8080', 8080],
    [undefined, undefined, 4100],
  ])('%s with PORT %s is %i', (url, given, port) => {
    expect(ServeCommand.portOf(url, given ?? '')).toBe(port);
  });
});
